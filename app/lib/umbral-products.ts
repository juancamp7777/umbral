import type { SupabaseClient } from "@supabase/supabase-js";
import { creditsForAmount } from "@/lib/grants";
import { getCommissionStatus } from "@/lib/commission-server";

/**
 * 🧾 Los productos propios de Umbral y su precio en dólares, decidido por el servidor (el
 * navegador nunca pone montos). Lo usan todas las formas de pago que no son PayPal: cripto (Helio)
 * y pesos (Wompi).
 */

export type UmbralProduct = "PREDATOR" | "IA_ENERGY" | "WHITELABEL" | "COMMISSION";
export const UMBRAL_PRODUCTS: UmbralProduct[] = ["PREDATOR", "IA_ENERGY", "WHITELABEL", "COMMISSION"];

export const PRODUCT_PRICES_USD = { PREDATOR: 29, WHITELABEL: 49 } as const;
export const CREDIT_TIERS_USD = [9, 29, 99];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUmbralProduct(v: unknown): v is UmbralProduct {
  return typeof v === "string" && (UMBRAL_PRODUCTS as string[]).includes(v);
}

/** Precio en dólares de un producto para este usuario (la comisión es lo que tenga pendiente). */
export async function priceUmbralProduct(
  admin: SupabaseClient,
  userId: string,
  input: { product: string; tier?: unknown; tenantId?: unknown },
): Promise<{ amount: number; targetId: string | null } | { error: string }> {
  const product = String(input.product || "").toUpperCase();
  if (product === "PREDATOR") return { amount: PRODUCT_PRICES_USD.PREDATOR, targetId: null };
  if (product === "IA_ENERGY") {
    const tier = Number(input.tier);
    if (!CREDIT_TIERS_USD.includes(tier) || creditsForAmount(tier) <= 0) return { error: "TRAMO_INVALIDO" };
    return { amount: tier, targetId: null };
  }
  if (product === "WHITELABEL") {
    const tenantId = String(input.tenantId || "");
    if (!UUID_RE.test(tenantId)) return { error: "MARCA_INVALIDA" };
    const { data: tn } = await admin.from("tenants").select("id, owner_id, plan").eq("id", tenantId).maybeSingle();
    if (!tn || tn.plan === "master") return { error: "MARCA_INVALIDA" };
    if (tn.owner_id && tn.owner_id !== userId) return { error: "MARCA_AJENA" };
    return { amount: PRODUCT_PRICES_USD.WHITELABEL, targetId: tenantId };
  }
  if (product === "COMMISSION") {
    const status = await getCommissionStatus(admin, userId);
    const pending = Math.round(Number(status?.pending || 0) * 100) / 100;
    if (!(pending > 0)) return { error: "SIN_COMISION_PENDIENTE" };
    return { amount: pending, targetId: null };
  }
  return { error: "PRODUCTO_INVALIDO" };
}
