import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { confirmCreatorSale } from "@/lib/commission-server";

/**
 * El comprador acaba de pagar un producto de un creador: verificamos la orden con PayPal y
 * liquidamos la venta al instante (acceso, comisión de Umbral y, si la plata fue directo al
 * creador, su deuda). El webhook de PayPal hace lo mismo como respaldo; nunca se cuenta dos veces.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
    const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ ok: false, error: "NO_AUTORIZADO" }, { status: 401 });
    }

    const { orderId } = await req.json();
    const result = await confirmCreatorSale(supabase, String(orderId || ""), user.id);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.reason }, { status: 400 });
    }
    return NextResponse.json({ ok: true, already: !!result.already });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error?.message || "ERROR" }, { status: 500 });
  }
}
