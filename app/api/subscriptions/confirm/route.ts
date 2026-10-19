import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyPayPalEvent } from "@/lib/paypal-verify";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 🔁 El miembro acaba de suscribirse a una comunidad: verificamos la suscripción con PayPal y le
 * damos el acceso al instante. Antes el navegador intentaba guardarla, RLS lo bloqueaba y salía
 * "Fallo de registro" aunque la suscripción sí quedaba activa. La plata la reparte el webhook
 * con cada cobro mensual (PAYMENT.SALE.COMPLETED).
 */
export async function POST(req: Request) {
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const { data: authData } = token ? await supabase.auth.getUser(token) : { data: { user: null } };
    const user = authData?.user;
    if (!user) return NextResponse.json({ ok: false, error: "NO_AUTORIZADO" }, { status: 401 });

    const { subscriptionId } = await req.json().catch(() => ({}));
    const verified = await verifyPayPalEvent("BILLING.SUBSCRIPTION.ACTIVATED", { id: String(subscriptionId || "") });
    if (!verified.ok) {
      // Recién aprobada puede tardar unos segundos en quedar ACTIVA: el webhook la confirma.
      return NextResponse.json({ ok: false, error: verified.reason, pending: true }, { status: 202 });
    }

    const [communityId, buyerId] = verified.customId.split("|");
    if (buyerId !== user.id || !UUID_RE.test(communityId || "")) {
      return NextResponse.json({ ok: false, error: "NO_ES_TUYA" }, { status: 400 });
    }

    const { data: comm } = await supabase
      .from("communities")
      .select("id, price, paypal_plan_id")
      .eq("id", communityId)
      .maybeSingle();
    if (!comm) return NextResponse.json({ ok: false, error: "COMUNIDAD_INEXISTENTE" }, { status: 404 });

    const planOk = !!verified.planId && verified.planId === comm.paypal_plan_id;
    const precioOk = verified.amount > 0 && verified.amount + 0.01 >= Number(comm.price || 0);
    if (!planOk && !precioOk) return NextResponse.json({ ok: false, error: "PLAN_NO_CORRESPONDE" }, { status: 400 });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    const { error } = await supabase.from("purchases").upsert(
      {
        user_id: user.id,
        community_id: communityId,
        status: "active",
        price: verified.amount || Number(comm.price || 0),
        expires_at: expiresAt.toISOString(),
        subscription_id: verified.subscriptionId,
      },
      { onConflict: "user_id,community_id" },
    );
    if (error) {
      console.error("❌ Suscripción: no se pudo dar el acceso:", error.message);
      return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error?.message || "ERROR" }, { status: 500 });
  }
}
