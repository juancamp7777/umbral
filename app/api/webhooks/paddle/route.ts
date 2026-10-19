import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto"; // 🛡️ Para validar el sello de Paddle
import { findCreatorSale, settleCreatorSale } from "@/lib/commission-server";
import { ensureCommunityPlan } from "@/lib/paypal-plan";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 🛡️ Firma de Paddle: cabecera "Paddle-Signature: ts=<unix>;h1=<hmac>" donde
 * hmac = HMAC-SHA256(PADDLE_WEBHOOK_SECRET, `${ts}:${cuerpo crudo}`). Antes solo se revisaba que la
 * cabecera existiera: cualquiera podía inventar un pago y darse accesos.
 */
function verifyPaddleSignature(rawBody: string, header: string): boolean {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const parts = Object.fromEntries(
    header.split(";").map((kv) => {
      const i = kv.indexOf("=");
      return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()];
    }),
  ) as Record<string, string>;
  const ts = parts.ts;
  const signatures = header
    .split(";")
    .filter((kv) => kv.trim().startsWith("h1="))
    .map((kv) => kv.trim().slice(3));
  if (!ts || !signatures.length) return false;
  // Evita que se reenvíe un webhook viejo (5 minutos de margen).
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${ts}:${rawBody}`).digest("hex");
  return signatures.some((sig) => {
    try {
      return sig.length === expected.length && crypto.timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(expected, "hex"));
    } catch {
      return false;
    }
  });
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text(); // Necesario para validar la firma
    if (!verifyPaddleSignature(rawBody, req.headers.get("paddle-signature") || "")) {
      console.error("⛔ Webhook de Paddle con firma inválida. Rechazado.");
      return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
    }
    const body = JSON.parse(rawBody);

    const { event_type: eventType, data } = body;
    if (eventType !== "transaction.completed") {
      return NextResponse.json({ received: true });
    }

    // 🛡️ CÁMARA 2: SEGURO DE IDEMPOTENCIA (Anti-Duplicados)
    const transactionId = String(data?.id || data?.transaction_id || "");
    if (!transactionId) return NextResponse.json({ received: true });
    const { data: yaProcesado } = await supabase
      .from("platform_earnings")
      .select("id")
      .eq("details", `PADDLE_TX: ${transactionId}`)
      .maybeSingle();
    if (yaProcesado) return NextResponse.json({ received: true, note: "TX ya registrada" });

    // --- EXTRACCIÓN DE METADATOS ---
    const customId = String(data?.custom_data?.custom_id || "");
    if (!customId.includes("|")) return NextResponse.json({ received: true });
    const [idFragment, secondField] = customId.split("|");

    // Paddle Billing manda los montos en centavos (texto). Se usa el subtotal (sin impuestos).
    const currency = String(data?.currency_code || data?.details?.totals?.currency_code || "USD");
    if (currency !== "USD") return NextResponse.json({ received: true, note: "Moneda no soportada" });
    const totals = data?.details?.totals || {};
    const amount = Math.round(Number(totals.subtotal ?? totals.total ?? 0)) / 100;
    if (!(amount > 0)) return NextResponse.json({ received: true });

    // 🧱 NODO EXTRA ($10): crea la comunidad que esperaba el pago.
    if (idFragment === "EXTRA_NODE") {
      const pendingId = secondField;
      const { data: pendingData } = await supabase.from("pending_communities").select("*").eq("id", pendingId).maybeSingle();
      if (!pendingData || amount < 9.99) return NextResponse.json({ received: true });

      const { data: newComm, error: insertError } = await supabase
        .from("communities")
        .insert({
          title: pendingData.title, slug: pendingData.slug, description: pendingData.description,
          category: pendingData.category, is_premium: pendingData.is_premium, owner_id: pendingData.user_id,
          price: pendingData.is_premium ? Number(pendingData.price || 0) : 0, status: "active",
        })
        .select("id")
        .single();
      if (!insertError) {
        await supabase.from("pending_communities").delete().eq("id", pendingId);
        await registrarGanancia(amount, "extra_node_fee_paddle", `PADDLE_TX: ${transactionId}`, pendingData.user_id);
        if (pendingData.is_premium && newComm?.id) await ensureCommunityPlan(supabase, newComm.id);
        await sendTelegram(`🚀 *NODO EXTRA DESBLOQUEADO (Paddle)*\nComunidad: ${pendingData.title}\nMonto: $${amount}`);
      } else {
        console.error("❌ Paddle nodo extra:", insertError.message);
      }
      return NextResponse.json({ received: true });
    }

    const userId = secondField;
    if (!UUID_RE.test(userId || "")) return NextResponse.json({ received: true });

    // 🛒 PRODUCTO / RECURSO / EVENTO de un creador. Paddle cobra para Umbral (vendedor oficial),
    // así que el creador recibe su parte como saldo y Umbral ya tiene su comisión.
    const sale = await findCreatorSale(supabase, idFragment);
    if (sale) {
      if (sale.price > 0 && amount + 0.01 < sale.price) {
        console.warn(`⚠️ Paddle: pago de $${amount} por un producto de $${sale.price} (${idFragment}). No se entrega.`);
        await registrarGanancia(amount, "paddle_underpaid", `PADDLE_TX: ${transactionId}`, userId, sale.communityId);
        return NextResponse.json({ received: true });
      }
      await settleCreatorSale(supabase, {
        saleId: idFragment,
        buyerId: userId,
        amount,
        captureId: `paddle:${transactionId}`,
        orderId: transactionId,
        direct: false,
      });
      // (La compra queda registrada una sola vez por transacción: settleCreatorSale usa
      // "paddle:<id>" como llave única, así que un reintento de Paddle no la duplica.)
      return NextResponse.json({ received: true });
    }

    // 🔁 MEMBRESÍA de una comunidad (30 días)
    const { data: comm } = UUID_RE.test(idFragment)
      ? await supabase.from("communities").select("id, owner_id, price").eq("id", idFragment).maybeSingle()
      : { data: null };
    if (!comm) return NextResponse.json({ received: true });
    if (amount + 0.01 < Number(comm.price || 0)) {
      console.warn(`⚠️ Paddle: membresía pagada por debajo del precio ($${amount} de $${comm.price}).`);
      await registrarGanancia(amount, "paddle_underpaid", `PADDLE_TX: ${transactionId}`, userId, comm.id);
      return NextResponse.json({ received: true });
    }

    const { data: activeComm } = await supabase.rpc("get_active_commission", { target_community_id: comm.id });
    const { data: volRate } = await supabase.rpc("get_creator_rate", { p_creator: comm.owner_id });
    const tasa = Math.min(Number(activeComm || 0.05), Number(volRate || 0.05));
    const miComision = amount * tasa;

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    await supabase.from("purchases").upsert(
      { user_id: userId, community_id: comm.id, status: "active", price: amount, commission_amount: miComision, expires_at: expiresAt.toISOString() },
      { onConflict: "user_id,community_id" },
    );
    if (comm.owner_id) {
      await supabase.rpc("increment_creator_balance", { creator_id_input: comm.owner_id, amount_input: amount - miComision });
    }
    await registrarGanancia(miComision, "paddle_membership_fee", `PADDLE_TX: ${transactionId}`, userId, comm.id);
    await sendTelegram(`📈 *MEMBRESÍA (Paddle)*\n💰 Tu comisión: $${miComision.toFixed(2)}\n💸 Venta total: $${amount}`);

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error("❌ Fallo crítico Webhook Paddle:", err.message);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 }); // Paddle reintenta
  }
}

// Función auxiliar para mantener el búnker ordenado
// (platform_earnings no tiene columna user_id: antes este insert fallaba y no quedaba nada anotado)
async function registrarGanancia(amount: number, source: string, details: string, _userId: string, communityId?: string | null) {
  const { error } = await supabase.from("platform_earnings").insert({ amount, source, details, community_id: communityId || null });
  if (error) console.error("❌ Paddle: no se pudo anotar la ganancia:", error.message);
}

async function sendTelegram(text: string) {
  try {
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: text, parse_mode: "Markdown" }),
    });
  } catch (e) { console.error("Error Telegram:", e); }
}
