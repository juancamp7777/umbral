import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { findCreatorSale } from "@/lib/commission-server";
import { ensureCommunityPlan } from "@/lib/paypal-plan";
import { loadHelioSettings, settleCryptoCharge, type CryptoChargeRow } from "@/lib/crypto-payments";
import { rateLimited } from "@/lib/live-server";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const MI_WALLET_UMBRAL = "0x8e6a6b308fe0C76145166d75f4DD029BF5315841".toLowerCase();
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 🛡️ Firma de Helio (MoonPay Commerce): cabecera "X-Signature" = HMAC-SHA256 en hex del cuerpo
 * crudo, con el "sharedToken" que Helio entrega al crear el webhook (HELIO_WEBHOOK_TOKEN en Vercel).
 * Antes solo se revisaba que existiera una cabecera "helio-signature": cualquiera podía inventar
 * un pago con cripto y darse accesos o comunidades.
 */
function verifyHelioSignature(rawBody: string, signature: string): boolean {
  const secret = process.env.HELIO_WEBHOOK_TOKEN;
  if (!secret || !signature) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  try {
    return signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/**
 * 🪙 Aviso de Helio con su formato real (event "CREATED", transactionObject, chargeToken) para
 * los cobros de productos de Umbral (crypto_charges). El aviso solo dice "revisa este cobro":
 * el pago se confirma preguntándole a Helio por ese cobro, así que un aviso falso no entrega nada.
 * Si guardamos el token del aviso al activarlo, además se exige (Bearer o firma X-Signature).
 */
async function handlePaylinkEvent(req: NextRequest, rawBody: string, body: any) {
  const settings = await loadHelioSettings(supabase);
  if (settings.webhookToken) {
    const bearer = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const signature = req.headers.get("x-signature") || "";
    const okBearer = !!bearer && sameSecret(bearer, settings.webhookToken);
    const expected = crypto.createHmac("sha256", settings.webhookToken).update(rawBody).digest("hex");
    const okSignature = !!signature && signature.length === expected.length && sameSecret(signature, expected);
    if (!okBearer && !okSignature) return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
  }
  if (rateLimited("helio-webhook", 120, 60_000)) return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
  if (body?.event && body.event !== "CREATED") return NextResponse.json({ received: true });

  let tx: any = body?.transactionObject || null;
  if (!tx && typeof body?.transaction === "string") {
    try {
      tx = JSON.parse(body.transaction);
    } catch {
      tx = null;
    }
  }
  const token = String(body?.chargeToken || "").trim();
  let row: CryptoChargeRow | null = null;
  if (token) {
    const { data } = await supabase.from("crypto_charges").select("*").eq("helio_charge_token", token).maybeSingle();
    row = (data as CryptoChargeRow) || null;
  }
  if (!row) {
    let ref = "";
    try {
      ref = String(JSON.parse(String(tx?.meta?.customerDetails?.additionalJSON || "{}"))?.ref || "");
    } catch {
      ref = "";
    }
    if (UUID_RE.test(ref)) {
      const { data } = await supabase.from("crypto_charges").select("*").eq("id", ref).maybeSingle();
      row = (data as CryptoChargeRow) || null;
    }
  }
  if (!row) return NextResponse.json({ received: true, ignored: "COBRO_DESCONOCIDO" });
  const result = await settleCryptoCharge(supabase, row);
  return NextResponse.json({ received: true, status: result.status });
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    // Formato real de Helio (cobros de productos de Umbral). El formato viejo sigue abajo, igual.
    let peek: any = null;
    try {
      peek = JSON.parse(rawBody);
    } catch {
      peek = null;
    }
    if (peek && (peek.event === "CREATED" || peek.transactionObject || peek.chargeToken)) {
      return await handlePaylinkEvent(req, rawBody, peek);
    }
    if (!verifyHelioSignature(rawBody, req.headers.get("x-signature") || "")) {
      console.error(
        process.env.HELIO_WEBHOOK_TOKEN
          ? "⛔ Webhook de Helio con firma inválida. Rechazado."
          : "⛔ Webhook de Helio rechazado: falta HELIO_WEBHOOK_TOKEN en Vercel (sharedToken del webhook).",
      );
      return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
    }
    const body = JSON.parse(rawBody);
    const { event, data } = body;
    if (event !== "payment.success") return NextResponse.json({ received: true });

    const userId = String(data?.customer_id || "");
    const productId = String(data?.product_id || "");
    const amount = Number(data?.amount || 0);
    const recipients = Array.isArray(data?.recipients) ? data.recipients : [];

    // 🛡️ CÁMARA 2: Detector de Duplicados (Anti-Spam de Capital)
    const txRef = String(data?.transaction_signature || data?.id || "");
    if (!txRef) return NextResponse.json({ received: true });
    const { data: yaProcesado } = await supabase
      .from("platform_earnings")
      .select("id")
      .eq("details", `TX_REF: ${txRef}`)
      .maybeSingle();
    if (yaProcesado) return NextResponse.json({ received: true });

    // 🧱 NODO EXTRA ($10) pagado con cripto
    if (productId.startsWith("EXTRA_NODE|")) {
      const pendingId = productId.split("|")[1];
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
        await supabase.from("platform_earnings").insert({ amount, source: "extra_node_fee_crypto", details: `TX_REF: ${txRef}` });
        if (pendingData.is_premium && newComm?.id) await ensureCommunityPlan(supabase, newComm.id);
      } else {
        console.error("❌ Helio nodo extra:", insertError.message);
      }
      return NextResponse.json({ received: true });
    }

    if (!UUID_RE.test(userId) || !UUID_RE.test(productId)) return NextResponse.json({ received: true });

    // --- 🕵️ PEAJE: la parte de Umbral llega en el mismo pago (split a la billetera de Umbral) ---
    const sale = await findCreatorSale(supabase, productId);
    const communityId = sale?.communityId || productId;
    const { data: activeCommission } = await supabase.rpc("get_active_commission", { target_community_id: communityId });
    const tasaPeaje = Number(activeCommission || 0.05);
    const peajeEsperado = amount * tasaPeaje;

    const tributo = recipients.find((r: any) => String(r?.wallet || "").toLowerCase() === MI_WALLET_UMBRAL);
    if (!tributo || Number(tributo.amount) < peajeEsperado - 0.01) {
      await supabase.from("security_logs").insert({
        type: "TRIBUTE_EVASION_ATTEMPT",
        details: `TX: ${txRef} | Exp: ${peajeEsperado}, Rec: ${tributo?.amount || 0}`,
        user_id: userId,
      });
      return NextResponse.json({ error: "Tributo Inválido" }, { status: 403 });
    }

    // ⚡ Orden P2P de energía
    const { data: marketOrder } = await supabase
      .from("void_market_orders").select("id, price_usd").eq("id", productId).eq("status", "OPEN").maybeSingle();
    if (marketOrder) {
      if (amount + 0.01 < Number(marketOrder.price_usd || 0)) return NextResponse.json({ received: true });
      const { error: rpcError } = await supabase.rpc("execute_p2p_arbitrage", { p_order_id: productId, p_buyer_id: userId });
      if (!rpcError) {
        await supabase.from("platform_earnings").insert({ amount: amount * 0.1, source: "crypto_p2p_arbitrage_fee", details: `TX_REF: ${txRef}` });
      }
      return NextResponse.json({ received: true });
    }

    if (sale) {
      // 🛒 Producto / recurso / evento: precio real y acceso. La plata del creador ya le llegó en
      // el split, así que NO se suma a su saldo interno (antes se sumaba: Umbral no la tiene).
      if (sale.price > 0 && amount + 0.01 < sale.price) {
        console.warn(`⚠️ Helio: pago de $${amount} por un producto de $${sale.price}. No se entrega.`);
        return NextResponse.json({ received: true });
      }
      const { error: purchaseError } = await supabase.from("purchases_products").insert({
        product_id: productId, community_id: sale.communityId, user_id: userId,
        price: amount, commission_amount: peajeEsperado, status: "active", paypal_capture_id: `helio:${txRef}`,
      });
      if (purchaseError && purchaseError.code !== "23505") console.error("❌ Helio compra:", purchaseError.message);
    } else {
      // 🔁 Membresía (30 días)
      const { data: comm } = await supabase.from("communities").select("id, price").eq("id", productId).maybeSingle();
      if (!comm) return NextResponse.json({ received: true });
      if (amount + 0.01 < Number(comm.price || 0)) return NextResponse.json({ received: true });
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      await supabase.from("purchases").upsert({
        user_id: userId, community_id: productId, status: "active",
        price: amount, commission_amount: peajeEsperado, expires_at: expiresAt.toISOString(), type: "membership",
      }, { onConflict: "user_id,community_id" });
    }

    // Registro contable oficial con referencia de transacción
    await supabase.from("platform_earnings").insert({
      amount: peajeEsperado,
      source: "crypto_commission",
      community_id: sale?.communityId || productId,
      details: `TX_REF: ${txRef}`,
    });

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("❌ Webhook Helio:", error?.message);
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
