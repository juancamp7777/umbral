/**
 * 💸 Comisión de Umbral en ventas que el comprador le paga DIRECTO al creador por PayPal.
 * SOLO SERVIDOR (rutas API): usa credenciales de PayPal y el cliente service-role de Supabase.
 *
 * Flujo:
 *  1. Venta de un creador por PayPal -> el dinero va a su cuenta; el webhook anota en
 *     creator_commission_ledger lo que le debe a Umbral ('owed').
 *  2. El creador paga su comisión a la cuenta de Umbral (orden COMMISSION|<creador>).
 *  3. Aquí se VERIFICA con la API de PayPal que el pago existe, está completado y es de
 *     esa orden, y recién entonces se anota el pago ('paid'). Sin eso, no se borra nada.
 *  4. Regla de Juan: si debe $50 o más, o tiene comisión sin pagar hace más de 15 días,
 *     sus compradores no pueden pagarle por PayPal hasta que pague (create-order).
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export const PAYPAL_API_BASE = "https://api-m.paypal.com";
// Cuenta maestra de Umbral (la misma que ya usaba create-order como destino propio).
export const MASTER_PAYPAL_EMAIL = "juancampos77774444@gmail.com";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getPayPalAccessToken(): Promise<string | null> {
  try {
    const auth = Buffer.from(
      `${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}:${process.env.PAYPAL_SECRET}`,
    ).toString("base64");
    const res = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    const data = await res.json();
    return data?.access_token || null;
  } catch {
    return null;
  }
}

export type CommissionStatus = {
  owed: number;
  paid: number;
  pending: number;
  oldest_unpaid: string | null;
  due_at: string | null;
  limit_amount: number;
  limit_days: number;
  blocked: boolean;
};

export async function getCommissionStatus(
  supabase: SupabaseClient,
  creatorId: string,
): Promise<CommissionStatus | null> {
  const { data, error } = await supabase.rpc("creator_commission_status", { p_creator: creatorId });
  if (error || !data) return null;
  return {
    ...data,
    owed: Number(data.owed || 0),
    paid: Number(data.paid || 0),
    pending: Number(data.pending || 0),
    blocked: data.blocked === true,
  } as CommissionStatus;
}

/**
 * ¿Este productId es un producto/recurso/evento de un creador? Devuelve el dueño, el correo
 * PayPal de su comunidad y el precio en dólares (solo los productos tienen precio; recursos y
 * eventos se pagan con energía -> 0). Todo leído de la base de datos, no del navegador.
 */
export async function findCreatorSale(
  supabase: SupabaseClient,
  productId: string | null | undefined,
): Promise<{
  ownerId: string;
  communityId: string;
  paypalEmail: string | null;
  price: number;
  isProduct: boolean;
} | null> {
  if (!productId || !UUID_RE.test(productId)) return null;
  const [resProd, resRes, resEv] = await Promise.all([
    supabase.from("community_products").select("community_id, creator_id, price").eq("id", productId).maybeSingle(),
    supabase.from("community_resources").select("community_id").eq("id", productId).maybeSingle(),
    supabase.from("community_events").select("community_id").eq("id", productId).maybeSingle(),
  ]);
  const communityId =
    resProd.data?.community_id || resRes.data?.community_id || resEv.data?.community_id || null;
  if (!communityId) return null;
  const { data: comm } = await supabase
    .from("communities")
    .select("owner_id, paypal_email")
    .eq("id", communityId)
    .maybeSingle();
  // El vendedor es el dueño de la comunidad (a su PayPal va la plata). creator_id del producto
  // solo se usa si la comunidad no tiene dueño registrado.
  const ownerId = comm?.owner_id || resProd.data?.creator_id || null;
  if (!ownerId) return null;
  const email = typeof comm?.paypal_email === "string" ? comm.paypal_email.trim() : "";
  const price = Math.round(Number(resProd.data?.price || 0) * 100) / 100;
  return {
    ownerId,
    communityId,
    paypalEmail: email || null,
    price: price > 0 ? price : 0,
    isProduct: !!resProd.data,
  };
}

async function sendTelegram(text: string) {
  try {
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text, parse_mode: "Markdown" }),
    });
  } catch (e) {
    console.error("Error Telegram:", e);
  }
}

/**
 * 🛒 Liquida la venta de un creador ya cobrada por PayPal (antes vivía dentro del webhook).
 * La usan el webhook y la confirmación inmediata del navegador (/api/sales/confirm):
 * la compra se registra una sola vez por cobro de PayPal (índice único en paypal_capture_id),
 * así que llegue primero uno u otro, nada se cuenta doble.
 */
export async function settleCreatorSale(
  supabase: SupabaseClient,
  sale: {
    saleId: string;
    buyerId: string;
    amount: number;
    captureId: string | null;
    orderId?: string | null;
    direct: boolean; // la plata fue directo al PayPal del creador (create-order marcó "|D")
    offerId?: string | null; // 🤝 oferta negociada con energía (se descuenta la energía al pagar)
  },
): Promise<{ ok: boolean; already?: boolean; reason?: string }> {
  const item = await findCreatorSale(supabase, sale.saleId);
  if (!item) return { ok: false, reason: "NOT_A_SALE" };
  const { ownerId, communityId } = item;
  const amount = sale.amount;
  const txRef = sale.captureId;

  const { data: activeCommission } = await supabase.rpc("get_active_commission", { target_community_id: communityId });
  const { data: volRate } = await supabase.rpc("get_creator_rate", { p_creator: ownerId });
  // 🎁 El creador siempre paga la MENOR tarifa (override o por volumen): nunca más que antes.
  const tasaComision = Math.min(Number(activeCommission || 0.05), Number(volRate || 0.05));
  const miComision = amount * tasaComision;
  const pagoCreador = amount - miComision;

  // 1. La compra (da el acceso). Es el "candado": si este cobro ya se registró, no se repite nada.
  const { error: purchaseError } = await supabase.from("purchases_products").insert({
    product_id: sale.saleId,
    community_id: communityId,
    user_id: sale.buyerId,
    price: amount,
    commission_amount: miComision,
    status: "active",
    paypal_order_id: sale.orderId || null,
    paypal_capture_id: txRef,
  });
  if (purchaseError?.code === "23505") return { ok: true, already: true };
  if (purchaseError) console.error("❌ Venta: no se pudo registrar la compra:", purchaseError.message);

  // 🤝 Descuento negociado: ahora sí se descuenta la energía ofrecida (una sola vez).
  if (sale.offerId && UUID_RE.test(sale.offerId)) {
    const { error: offerError } = await supabase.rpc("consume_negotiated_offer", {
      p_offer: sale.offerId,
      p_user: sale.buyerId,
    });
    if (offerError) console.error("⚠️ Oferta negociada:", offerError.message);
  }

  // Saldo interno = lo que Umbral le debe al creador. Si la plata le llegó DIRECTO a su PayPal,
  // Umbral no la tiene: no se suma (antes se sumaba igual).
  if (!sale.direct) {
    await supabase.rpc("increment_creator_balance", { creator_id_input: ownerId, amount_input: pagoCreador });
  }

  await supabase.from("platform_earnings").insert({
    community_id: communityId,
    amount: miComision,
    source: "product_sale",
    details: `PAYPAL_TX: ${txRef} | Com. ${tasaComision * 100}% - Activo: ${sale.saleId}`,
  });

  // 💸 La plata fue DIRECTO al PayPal del creador: su comisión queda como deuda con Umbral.
  // tx_ref único -> nunca se anota dos veces.
  const comisionRedondeada = Math.round(miComision * 100) / 100;
  if (sale.direct && comisionRedondeada > 0 && txRef) {
    const { error: ledgerError } = await supabase.from("creator_commission_ledger").insert({
      creator_id: ownerId,
      community_id: communityId,
      kind: "owed",
      amount: comisionRedondeada,
      sale_amount: amount,
      tx_ref: `paypal-sale:${txRef}`,
    });
    if (ledgerError && ledgerError.code !== "23505") {
      console.error("❌ Comisión: no se pudo anotar la deuda:", ledgerError.message);
    }
  }

  // 🎁 Regalo de bienvenida: 50 créditos de energía IA en la PRIMERA venta real del creador.
  const { data: giftDone } = await supabase
    .from("creator_gifts")
    .select("id")
    .eq("creator_id", ownerId)
    .eq("gift_type", "welcome_credits")
    .maybeSingle();
  if (!giftDone) {
    await supabase.rpc("increment_credits", { user_id: ownerId, amount_to_add: 50 });
    await supabase
      .from("creator_gifts")
      .insert({ creator_id: ownerId, gift_type: "welcome_credits", detail: "50 creditos por primera venta real" });
    await sendTelegram(`🎁 *REGALO DE BIENVENIDA*\n50 creditos de energia a ${ownerId} (primera venta real).`);
  }

  await sendTelegram(
    `💰 *VENTA DE ACTIVO DETECTADA*\nMonto: $${amount}\nTu Comisión: $${miComision.toFixed(2)}\nComunidad: ${communityId}\nActivo ID: ${sale.saleId}${sale.direct ? "\n(Pagada directo al creador: comisión anotada como deuda)" : ""}`,
  );
  console.log("✅ [SISTEMA]: Activo liquidado con éxito.");
  return { ok: true };
}

/**
 * El comprador acaba de pagar un producto: verificamos la orden con PayPal y liquidamos la
 * venta al instante (el webhook hace lo mismo como respaldo).
 */
export async function confirmCreatorSale(
  supabase: SupabaseClient,
  orderId: string,
  buyerId: string,
): Promise<{ ok: boolean; already?: boolean; reason?: string }> {
  if (!orderId || !/^[A-Z0-9-]{6,64}$/i.test(orderId)) return { ok: false, reason: "BAD_ORDER_ID" };
  const token = await getPayPalAccessToken();
  if (!token) return { ok: false, reason: "PAYPAL_AUTH" };

  const res = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return { ok: false, reason: "ORDER_NOT_FOUND" };
  const order = await res.json();

  const pu = order?.purchase_units?.[0];
  const [saleId, orderBuyer, flag, offerId] = String(pu?.custom_id || "").split("|");
  if (orderBuyer !== buyerId) return { ok: false, reason: "WRONG_BUYER" };

  const capture = (pu?.payments?.captures || []).find((c: any) => c?.status === "COMPLETED");
  if (order?.status !== "COMPLETED" || !capture) return { ok: false, reason: "NOT_COMPLETED" };
  if (capture?.amount?.currency_code !== "USD") return { ok: false, reason: "BAD_CURRENCY" };
  const amount = Number(capture?.amount?.value || 0);
  if (!(amount > 0)) return { ok: false, reason: "BAD_AMOUNT" };

  // Solo productos: los recursos y eventos se siguen liquidando por el webhook.
  const item = await findCreatorSale(supabase, saleId);
  if (!item?.isProduct) return { ok: false, reason: "NOT_A_PRODUCT" };

  return settleCreatorSale(supabase, {
    saleId,
    buyerId,
    amount,
    captureId: capture.id,
    orderId,
    direct: flag === "D",
    offerId: offerId || null,
  });
}

/**
 * Verifica con PayPal una orden de pago de comisión y, si es real y está completada,
 * la anota como pagada. Idempotente: el mismo pago nunca se cuenta dos veces.
 */
export async function recordCommissionPayment(
  supabase: SupabaseClient,
  orderId: string,
  expectedCreatorId?: string,
): Promise<{ ok: boolean; reason?: string; amount?: number; creatorId?: string; already?: boolean }> {
  if (!orderId || !/^[A-Z0-9-]{6,64}$/i.test(orderId)) return { ok: false, reason: "BAD_ORDER_ID" };

  const token = await getPayPalAccessToken();
  if (!token) return { ok: false, reason: "PAYPAL_AUTH" };

  // Solo podemos leer órdenes creadas por la app de Umbral: una orden ajena no se puede usar aquí.
  const res = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return { ok: false, reason: "ORDER_NOT_FOUND" };
  const order = await res.json();

  const pu = order?.purchase_units?.[0];
  const customId: string = pu?.custom_id || "";
  if (!customId.startsWith("COMMISSION|")) return { ok: false, reason: "NOT_COMMISSION" };
  const creatorId = customId.split("|")[1] || "";
  if (!UUID_RE.test(creatorId)) return { ok: false, reason: "BAD_CREATOR" };
  if (expectedCreatorId && creatorId !== expectedCreatorId) return { ok: false, reason: "WRONG_CREATOR" };

  const capture = (pu?.payments?.captures || []).find((c: any) => c?.status === "COMPLETED");
  if (order?.status !== "COMPLETED" || !capture) return { ok: false, reason: "NOT_COMPLETED", creatorId };
  if (capture?.amount?.currency_code !== "USD") return { ok: false, reason: "BAD_CURRENCY", creatorId };
  const amount = Math.round(Number(capture?.amount?.value || 0) * 100) / 100;
  if (!(amount > 0)) return { ok: false, reason: "BAD_AMOUNT", creatorId };

  const { error } = await supabase.from("creator_commission_ledger").insert({
    creator_id: creatorId,
    kind: "paid",
    amount,
    tx_ref: `paypal-commission:${capture.id}`,
  });
  if (error) {
    if (error.code === "23505") return { ok: true, amount, creatorId, already: true };
    console.error("❌ Comisión: no se pudo anotar el pago:", error.message);
    return { ok: false, reason: "DB_ERROR", creatorId };
  }

  // Mismo formato que usa el webhook para su anti-duplicado (details = "PAYPAL_TX: <id>").
  await supabase.from("platform_earnings").insert({
    amount,
    source: "commission_payment",
    details: `PAYPAL_TX: ${capture.id}`,
  });

  return { ok: true, amount, creatorId };
}
