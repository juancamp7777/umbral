import type { SupabaseClient } from "@supabase/supabase-js";
import { chargeVerdict, createCharge, getCharge, helioKeys } from "@/lib/helio";
import { grantUmbralProduct } from "@/lib/grants";
import { priceUmbralProduct, UMBRAL_PRODUCTS, type UmbralProduct } from "@/lib/umbral-products";
import { sendTelegram } from "@/lib/notify";

/**
 * 🪙 Cobros con cripto de los productos propios de Umbral (MarketPredator, créditos de IA, marca
 * blanca y la comisión de los creadores), con Helio.
 *
 * Flujo: el servidor decide el monto, crea el cobro en Helio y guarda una fila en
 * crypto_charges. El comprador paga en la página de Helio. La entrega ocurre solo cuando el
 * servidor le pregunta a Helio por ESE cobro y Helio dice que está pagado, por el monto exacto
 * y en el enlace de Umbral (lo dispara el aviso de Helio o la página que espera el pago).
 * Cada cobro se entrega una sola vez.
 */

export type CryptoProduct = UmbralProduct;
export const CRYPTO_PRODUCTS: CryptoProduct[] = UMBRAL_PRODUCTS;

export type HelioSettings = {
  enabled?: boolean;
  paylinkId?: string;
  walletId?: string;
  walletAddress?: string;
  chain?: string;
  currency?: string;
  webhookId?: string;
  webhookToken?: string;
  testedAt?: string;
};

export type CryptoChargeRow = {
  id: string;
  user_id: string;
  product: CryptoProduct;
  target_id: string | null;
  amount_usd: number | string;
  status: "pending" | "paid" | "expired" | "review" | "failed";
  helio_charge_id: string | null;
  helio_charge_token: string | null;
  page_url: string | null;
  expires_at: string;
  paid_at: string | null;
  granted_at: string | null;
};

const SETTINGS_KEY = "helio";
const CHARGE_MINUTES = 60;

export async function loadHelioSettings(admin: SupabaseClient): Promise<HelioSettings> {
  const { data } = await admin.from("platform_settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  return ((data?.value as HelioSettings) || {}) as HelioSettings;
}

export async function saveHelioSettings(admin: SupabaseClient, patch: HelioSettings): Promise<HelioSettings> {
  const current = await loadHelioSettings(admin);
  const value = { ...current, ...patch };
  const { error } = await admin.from("platform_settings").upsert({ key: SETTINGS_KEY, value, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  return value;
}

/** ¿Se puede cobrar con cripto ahora? (llaves puestas y cobros activados por el admin). */
export async function cryptoReady(admin: SupabaseClient): Promise<HelioSettings | null> {
  if (!helioKeys()) return null;
  const s = await loadHelioSettings(admin);
  return s.enabled && s.paylinkId ? s : null;
}

/** Precio de cada producto, decidido por el servidor (el mismo para cripto y para pesos). */
export const priceCrypto = priceUmbralProduct;

/** Crea el cobro (fila + cobro en Helio) y devuelve la página de pago. */
export async function startCryptoCharge(
  admin: SupabaseClient,
  userId: string,
  input: { product: string; tier?: unknown; tenantId?: unknown },
  origin: string,
): Promise<{ id: string; pageUrl: string; amount: number } | { error: string }> {
  const settings = await cryptoReady(admin);
  if (!settings) return { error: "CRIPTO_APAGADO" };
  const price = await priceCrypto(admin, userId, input);
  if ("error" in price) return price;

  const expiresAt = new Date(Date.now() + CHARGE_MINUTES * 60_000);
  const { data: row, error } = await admin
    .from("crypto_charges")
    .insert({
      user_id: userId,
      product: String(input.product).toUpperCase(),
      target_id: price.targetId,
      amount_usd: price.amount,
      expires_at: expiresAt.toISOString(),
    })
    .select("id")
    .single();
  if (error || !row) return { error: "DB" };

  const res = await createCharge({
    paylinkId: settings.paylinkId as string,
    amountUsd: price.amount,
    ref: row.id,
    expiresAt,
    successUrl: `${origin}/payment-success?crypto=${row.id}`,
  });
  if (!res.charge) {
    await admin.from("crypto_charges").update({ status: "failed" }).eq("id", row.id);
    console.error("Helio no creó el cobro:", res.status, JSON.stringify(res.body).slice(0, 300));
    return { error: "HELIO_NO_RESPONDE" };
  }
  await admin
    .from("crypto_charges")
    .update({ helio_charge_id: res.charge.id || null, helio_charge_token: res.charge.token, page_url: res.charge.pageUrl })
    .eq("id", row.id);
  return { id: row.id, pageUrl: res.charge.pageUrl, amount: price.amount };
}

/** Entrega lo comprado (una sola vez). Si falla, queda para reintentar y se avisa a Juan. */
async function deliver(admin: SupabaseClient, row: CryptoChargeRow): Promise<boolean> {
  const { data: claimed } = await admin
    .from("crypto_charges")
    .update({ granted_at: new Date().toISOString() })
    .eq("id", row.id)
    .is("granted_at", null)
    .select("id")
    .maybeSingle();
  if (!claimed) return true; // ya se entregó (o la está entregando otra petición)

  const amount = Number(row.amount_usd);
  const ref = `HELIO_TX: ${row.id}`;
  let ok = false;
  let reason = "";
  try {
    const r = await grantUmbralProduct(admin, {
      product: row.product,
      userId: row.user_id,
      targetId: row.target_id,
      amountUsd: amount,
      ref,
      ledgerRef: `helio-commission:${row.id}`,
      via: "Cripto",
    });
    ok = r.ok;
    reason = r.reason || "";
  } catch (e: any) {
    ok = false;
    reason = String(e?.message || e);
  }
  if (!ok) {
    await admin.from("crypto_charges").update({ granted_at: null }).eq("id", row.id);
    await sendTelegram(`⚠️ *PAGO CRIPTO SIN ENTREGAR*\nCobro: ${row.id}\nProducto: ${row.product}\nMonto: $${amount}\nMotivo: ${reason || "desconocido"}\nSe reintenta solo.`);
  }
  return ok;
}

/**
 * Revisa un cobro con Helio y, si está pagado, lo entrega. Devuelve el estado final.
 * Se puede llamar muchas veces (la página que espera, el aviso de Helio): solo entrega una vez.
 */
export async function settleCryptoCharge(admin: SupabaseClient, rowOrId: CryptoChargeRow | string): Promise<{ status: CryptoChargeRow["status"]; delivered?: boolean }> {
  let row: CryptoChargeRow | null = typeof rowOrId === "string" ? null : rowOrId;
  if (!row) {
    const { data } = await admin.from("crypto_charges").select("*").eq("id", rowOrId).maybeSingle();
    row = (data as CryptoChargeRow) || null;
  }
  if (!row) return { status: "failed" };

  if (row.status === "paid") {
    const delivered = row.granted_at ? true : await deliver(admin, row);
    return { status: "paid", delivered };
  }
  if (row.status !== "pending" || !row.helio_charge_token) return { status: row.status };

  const settings = await loadHelioSettings(admin);
  const res = await getCharge(row.helio_charge_token);
  if (!res.ok) return { status: "pending" }; // Helio no respondió: se vuelve a intentar luego

  const verdict = chargeVerdict(res.body, { paylinkId: String(settings.paylinkId || ""), amountUsd: Number(row.amount_usd) });
  if (verdict === "paid") {
    const meta = res.body?.paylinkTx?.meta || {};
    const { data: won } = await admin
      .from("crypto_charges")
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        tx_signature: String(meta.transactionSignature || "").slice(0, 200) || null,
        paid_currency: String(meta.currency?.symbol || res.body?.currencySymbol || "").slice(0, 20) || null,
      })
      .eq("id", row.id)
      .eq("status", "pending")
      .select("*")
      .maybeSingle();
    const current = (won as CryptoChargeRow) || row;
    const delivered = await deliver(admin, { ...current, status: "paid" });
    return { status: "paid", delivered };
  }
  if (verdict === "expired") {
    await admin.from("crypto_charges").update({ status: "expired" }).eq("id", row.id).eq("status", "pending");
    return { status: "expired" };
  }
  if (verdict === "mismatch") {
    await admin.from("crypto_charges").update({ status: "review" }).eq("id", row.id).eq("status", "pending");
    await sendTelegram(`🔎 *PAGO CRIPTO PARA REVISAR*\nCobro: ${row.id}\nProducto: ${row.product}\nEsperado: $${row.amount_usd}\nHelio dice que se pagó, pero el monto o el enlace no coinciden. No se entregó.`);
    return { status: "review" };
  }
  return { status: "pending" };
}
