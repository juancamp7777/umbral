import type { SupabaseClient } from "@supabase/supabase-js";
import { provisionTenantDomain } from "@/lib/subdomain";
import { sendTelegram } from "@/lib/notify";

/**
 * 🎁 Entrega de los productos propios de Umbral (MarketPredator, créditos de IA, marca blanca),
 * igual para cualquier forma de pago (PayPal o cripto). Quien llama ya confirmó el pago con la
 * pasarela; aquí solo se entrega, una sola vez por referencia de pago.
 *
 * `ref` es la referencia única del pago con su origen (p. ej. "PAYPAL_TX: 5AB…" o
 * "HELIO_TX: <id>"). Se guarda en platform_earnings.details y es lo que evita entregar dos veces
 * si la pasarela avisa de nuevo.
 */

export type GrantResult = { ok: boolean; already?: boolean; reason?: string };

/** Créditos de IA por monto pagado (los mismos tramos de siempre: US$9, 29 y 99). */
export function creditsForAmount(amount: number): number {
  if (amount >= 9 && amount < 15) return 50;
  if (amount >= 28 && amount < 40) return 250;
  if (amount >= 98) return 1000;
  return 0;
}

async function alreadyGranted(admin: SupabaseClient, source: string, ref: string): Promise<boolean> {
  const { data } = await admin.from("platform_earnings").select("id").eq("source", source).ilike("details", `%${ref}%`).limit(1);
  return (data || []).length > 0;
}

/** Suma 30 días a una fecha de vencimiento (desde hoy si ya venció o no había). */
function plus30(current: string | null | undefined): Date {
  const now = new Date();
  const anchor = current && new Date(current) > now ? new Date(current) : now;
  anchor.setDate(anchor.getDate() + 30);
  return anchor;
}

/** 🎯 MarketPredator por 30 días (se suman a lo que le quede). */
export async function grantPredator(admin: SupabaseClient, input: { userId: string; amount: number; ref: string; via: string }): Promise<GrantResult> {
  if (await alreadyGranted(admin, "predator_sale", input.ref)) return { ok: true, already: true };
  if (input.amount < 25) {
    console.warn(`⚠️ Pago PREDATOR insuficiente ($${input.amount}) de ${input.userId}. No se otorga.`);
    return { ok: false, reason: "MONTO_INSUFICIENTE" };
  }
  const { data: prof } = await admin.from("profiles").select("predator_expires_at").eq("id", input.userId).maybeSingle();
  const until = plus30(prof?.predator_expires_at);
  const { error } = await admin
    .from("profiles")
    .update({ has_predator: true, predator_expires_at: until.toISOString() })
    .eq("id", input.userId);
  if (error) return { ok: false, reason: `DB: ${error.message}` };
  await admin.from("platform_earnings").insert({
    amount: input.amount,
    source: "predator_sale",
    details: `${input.ref} | MarketPredator 30d para ${input.userId}`,
  });
  await sendTelegram(`🎯 *MARKETPREDATOR DESBLOQUEADO* (${input.via})\nUsuario: ${input.userId}\nMonto: $${input.amount}\nVence: ${until.toLocaleDateString()}`);
  return { ok: true };
}

/** ⚡ Créditos de IA según el tramo pagado. */
export async function grantAiCredits(admin: SupabaseClient, input: { userId: string; amount: number; ref: string; via: string }): Promise<GrantResult> {
  if (await alreadyGranted(admin, "ia_energy_sale", input.ref)) return { ok: true, already: true };
  const credits = creditsForAmount(input.amount);
  if (credits <= 0) return { ok: false, reason: "MONTO_SIN_TRAMO" };
  const { error } = await admin.rpc("increment_credits", { user_id: input.userId, amount_to_add: credits });
  if (error) {
    console.error("❌ [CRÍTICO]: Error sumando créditos de IA:", error.message);
    return { ok: false, reason: `DB: ${error.message}` };
  }
  await admin.from("platform_earnings").insert({
    amount: input.amount,
    source: "ia_energy_sale",
    details: `${input.ref} | Recarga IA: ${credits} cr. para ${input.userId}`,
  });
  await sendTelegram(`⚡ *RECARGA DE ENERGÍA IA* (${input.via})\nUsuario: ${input.userId}\nCréditos: +${credits}\nMonto: $${input.amount}`);
  return { ok: true };
}

/** 🏷️ Marca blanca por 30 días y su subdominio (cliente.umbral.network). */
export async function grantWhiteLabel(admin: SupabaseClient, input: { tenantId: string; amount: number; ref: string; via: string }): Promise<GrantResult> {
  if (await alreadyGranted(admin, "whitelabel_sale", input.ref)) return { ok: true, already: true };
  if (!(input.amount >= 45) || !input.tenantId) return { ok: false, reason: "MONTO_INSUFICIENTE" };
  const { data: tn } = await admin.from("tenants").select("plan_expires_at, slug").eq("id", input.tenantId).maybeSingle();
  if (!tn) return { ok: false, reason: "MARCA_NO_EXISTE" };
  const until = plus30(tn.plan_expires_at);
  const { error } = await admin
    .from("tenants")
    .update({ plan: "whitelabel", status: "active", plan_expires_at: until.toISOString() })
    .eq("id", input.tenantId);
  if (error) return { ok: false, reason: `DB: ${error.message}` };
  await admin.from("platform_earnings").insert({
    amount: input.amount,
    source: "whitelabel_sale",
    details: `${input.ref} | White-label 30d tenant ${input.tenantId}`,
  });
  // 🌐 Su subdominio (Vercel + Cloudflare). Si faltan permisos, el aviso trae los pasos a mano.
  const dom = await provisionTenantDomain(admin, input.tenantId).catch((e: any) => ({ status: "error", error: String(e?.message || e) }));
  const domLine =
    dom.status === "ready"
      ? `Dominio: ${tn.slug}.umbral.network ✅`
      : `⚠️ Falta crear el dominio ${tn.slug}.umbral.network a mano (Cloudflare: CNAME ${tn.slug} → cname.vercel-dns.com, sin proxy; Vercel: agregar el dominio al proyecto). Motivo: ${(dom as any).error || dom.status}`;
  await sendTelegram(`🏷️ *WHITE-LABEL ACTIVADO* (${input.via})\nTenant: ${input.tenantId}\nMonto: $${input.amount}\nVence: ${until.toLocaleDateString()}\n${domLine}`);
  return { ok: true };
}

/**
 * Entrega cualquiera de los productos de Umbral ya pagado (cripto o pesos). `ref` evita entregar
 * dos veces; `ledgerRef` es la referencia única del pago de comisión en creator_commission_ledger.
 */
export async function grantUmbralProduct(
  admin: SupabaseClient,
  input: {
    product: string;
    userId: string;
    targetId: string | null;
    amountUsd: number;
    ref: string;
    ledgerRef: string;
    via: string;
  },
): Promise<GrantResult> {
  const { product, userId, amountUsd: amount, ref, via } = input;
  if (product === "PREDATOR") return grantPredator(admin, { userId, amount, ref, via });
  if (product === "IA_ENERGY") return grantAiCredits(admin, { userId, amount, ref, via });
  if (product === "WHITELABEL") return grantWhiteLabel(admin, { tenantId: String(input.targetId || ""), amount, ref, via });
  if (product === "COMMISSION") {
    const { error } = await admin
      .from("creator_commission_ledger")
      .insert({ creator_id: userId, kind: "paid", amount, tx_ref: input.ledgerRef });
    if (error?.code === "23505") return { ok: true, already: true };
    if (error) return { ok: false, reason: error.message };
    await admin.from("platform_earnings").insert({ amount, source: "commission_payment", details: ref });
    await sendTelegram(`💸 *COMISIÓN PAGADA* (${via})\nCreador: ${userId}\nMonto: $${amount}`);
    return { ok: true };
  }
  return { ok: false, reason: "PRODUCTO_INVALIDO" };
}
