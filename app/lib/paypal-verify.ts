/**
 * 🛡️ Verificación de eventos de PayPal CONSULTANDO A PAYPAL (no se confía en el cuerpo del webhook).
 * SOLO SERVIDOR.
 *
 * Un webhook falso (mandado por cualquiera a /api/webhooks/paypal) no puede dar nada: el monto,
 * el custom_id y el estado se leen de la API de PayPal con las credenciales de Umbral. Solo
 * existen órdenes/suscripciones que la app de Umbral creó, así que no se pueden inventar.
 */

import { PAYPAL_API_BASE, getPayPalAccessToken } from "@/lib/commission-server";

export type VerifiedPayPalEvent =
  | {
      ok: true;
      kind: "capture" | "subscription" | "sale";
      txRef: string; // id del cobro / venta / suscripción
      customId: string;
      amount: number; // USD
      orderId?: string;
      subscriptionId?: string;
      planId?: string;
      subscriptionStatus?: string;
    }
  | { ok: false; reason: string; retry?: boolean };

async function ppGet(path: string, token: string): Promise<{ status: number; data: any }> {
  const res = await fetch(`${PAYPAL_API_BASE}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  let data: any = null;
  try {
    data = await res.json();
  } catch {}
  return { status: res.status, data };
}

const SAFE_ID = /^[A-Za-z0-9-]{3,64}$/;

export async function verifyPayPalEvent(eventType: string, resource: any): Promise<VerifiedPayPalEvent> {
  const token = await getPayPalAccessToken();
  if (!token) return { ok: false, reason: "PAYPAL_AUTH", retry: true };

  // 💳 Pago único (orden capturada): se busca la orden y, dentro, este cobro.
  if (eventType === "PAYMENT.CAPTURE.COMPLETED") {
    const captureId = String(resource?.id || "");
    const orderId = String(resource?.supplementary_data?.related_ids?.order_id || "");
    if (!SAFE_ID.test(captureId) || !SAFE_ID.test(orderId)) return { ok: false, reason: "SIN_ORDEN" };
    const { status, data: order } = await ppGet(`/v2/checkout/orders/${encodeURIComponent(orderId)}`, token);
    if (status === 404 || status === 400) return { ok: false, reason: "ORDEN_INEXISTENTE" };
    if (status !== 200) return { ok: false, reason: "PAYPAL_ERROR", retry: true };
    const pu = order?.purchase_units?.[0];
    const capture = (pu?.payments?.captures || []).find((c: any) => c?.id === captureId);
    if (!capture || capture.status !== "COMPLETED") return { ok: false, reason: "COBRO_NO_COMPLETADO" };
    if (capture.amount?.currency_code !== "USD") return { ok: false, reason: "MONEDA" };
    return {
      ok: true,
      kind: "capture",
      txRef: captureId,
      customId: String(pu?.custom_id || ""),
      amount: Number(capture.amount?.value || 0),
      orderId,
    };
  }

  // 🔁 Suscripción activada: se lee la suscripción.
  if (eventType === "BILLING.SUBSCRIPTION.ACTIVATED") {
    const subId = String(resource?.id || "");
    if (!SAFE_ID.test(subId)) return { ok: false, reason: "SIN_SUSCRIPCION" };
    const { status, data: sub } = await ppGet(`/v1/billing/subscriptions/${encodeURIComponent(subId)}`, token);
    if (status === 404 || status === 400) return { ok: false, reason: "SUSCRIPCION_INEXISTENTE" };
    if (status !== 200) return { ok: false, reason: "PAYPAL_ERROR", retry: true };
    if (sub?.status !== "ACTIVE") return { ok: false, reason: "SUSCRIPCION_NO_ACTIVA" };
    const last = sub?.billing_info?.last_payment?.amount;
    return {
      ok: true,
      kind: "subscription",
      txRef: subId,
      customId: String(sub?.custom_id || ""),
      amount: last?.currency_code === "USD" ? Number(last?.value || 0) : 0,
      subscriptionId: subId,
      planId: String(sub?.plan_id || ""),
      subscriptionStatus: sub?.status,
    };
  }

  // 💵 Cobro mensual de una suscripción: se lee la venta y su suscripción.
  if (eventType === "PAYMENT.SALE.COMPLETED") {
    const saleId = String(resource?.id || "");
    if (!SAFE_ID.test(saleId)) return { ok: false, reason: "SIN_VENTA" };
    const { status, data: sale } = await ppGet(`/v1/payments/sale/${encodeURIComponent(saleId)}`, token);
    if (status === 404 || status === 400) return { ok: false, reason: "VENTA_INEXISTENTE" };
    if (status !== 200) return { ok: false, reason: "PAYPAL_ERROR", retry: true };
    if (String(sale?.state || "").toLowerCase() !== "completed") return { ok: false, reason: "VENTA_NO_COMPLETADA" };
    if (sale?.amount?.currency && sale.amount.currency !== "USD") return { ok: false, reason: "MONEDA" };
    const subId = String(sale?.billing_agreement_id || "");
    let customId = String(sale?.custom || "");
    let planId = "";
    if (SAFE_ID.test(subId)) {
      const { status: s2, data: sub } = await ppGet(`/v1/billing/subscriptions/${encodeURIComponent(subId)}`, token);
      if (s2 === 200) {
        customId = customId || String(sub?.custom_id || "");
        planId = String(sub?.plan_id || "");
      } else if (s2 >= 500) {
        return { ok: false, reason: "PAYPAL_ERROR", retry: true };
      }
    }
    return {
      ok: true,
      kind: "sale",
      txRef: saleId,
      customId,
      amount: Number(sale?.amount?.total || 0),
      subscriptionId: subId || undefined,
      planId: planId || undefined,
    };
  }

  return { ok: false, reason: "EVENTO_NO_USADO" };
}
