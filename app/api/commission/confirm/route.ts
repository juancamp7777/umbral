import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { recordCommissionPayment } from "@/lib/commission-server";

/**
 * El creador acaba de pagar su comisión: verificamos con PayPal que el pago es real y está
 * completado, y lo anotamos al instante (el webhook hace lo mismo como respaldo; nunca se
 * cuenta dos veces).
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
    const result = await recordCommissionPayment(supabase, String(orderId || ""), user.id);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.reason }, { status: 400 });
    }

    const { data: status } = await supabase.rpc("creator_commission_status", { p_creator: user.id });
    return NextResponse.json({ ok: true, amount: result.amount, status });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error?.message || "ERROR" }, { status: 500 });
  }
}
