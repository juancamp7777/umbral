/**
 * 🔁 Plan mensual de PayPal de una comunidad premium. SOLO SERVIDOR.
 * El precio y el nombre salen de la base de datos.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { PAYPAL_API_BASE, getPayPalAccessToken } from "@/lib/commission-server";

export async function ensureCommunityPlan(
  supabase: SupabaseClient,
  communityId: string,
  opts: { force?: boolean } = {},
): Promise<{ ok: true; planId: string; created: boolean } | { ok: false; error: string; details?: any }> {
  const { data: comm } = await supabase
    .from("communities")
    .select("id, title, price, paypal_plan_id")
    .eq("id", communityId)
    .maybeSingle();
  if (!comm) return { ok: false, error: "COMUNIDAD_INEXISTENTE" };
  if (comm.paypal_plan_id && !opts.force) return { ok: true, planId: comm.paypal_plan_id, created: false };

  const price = Math.round(Number(comm.price || 0) * 100) / 100;
  if (!(price > 0)) return { ok: false, error: "COMUNIDAD_GRATIS" };

  const token = await getPayPalAccessToken();
  if (!token) return { ok: false, error: "PAYPAL_AUTH" };
  const title = String(comm.title || "Comunidad").slice(0, 100);

  const prodRes = await fetch(`${PAYPAL_API_BASE}/v1/catalogs/products`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ name: `Membresía: ${title}`, type: "SERVICE", category: "SOFTWARE" }),
  });
  const product = await prodRes.json().catch(() => ({}));
  if (!product?.id) return { ok: false, error: "PAYPAL_PRODUCTO", details: product };

  const planRes = await fetch(`${PAYPAL_API_BASE}/v1/billing/plans`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      product_id: product.id,
      name: `Plan Mensual: ${title}`,
      billing_cycles: [
        {
          frequency: { interval_unit: "MONTH", interval_count: 1 },
          tenure_type: "REGULAR",
          sequence: 1,
          total_cycles: 0, // hasta cancelar
          pricing_scheme: { fixed_price: { value: price.toFixed(2), currency_code: "USD" } },
        },
      ],
      payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 3 },
    }),
  });
  const plan = await planRes.json().catch(() => ({}));
  if (!plan?.id) return { ok: false, error: "PAYPAL_PLAN", details: plan };

  const { error } = await supabase.from("communities").update({ paypal_plan_id: plan.id }).eq("id", communityId);
  if (error) return { ok: false, error: "DB_ERROR", details: error.message };
  return { ok: true, planId: plan.id, created: true };
}
