import { randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkoutUrl, getTransaction, methodLabel, txVerdict, wompiKeys, type WompiKeys, type WompiTx } from "@/lib/wompi";
import { copFromUsd, formatCop, MAX_COP_PER_USD, MIN_COP_PER_USD } from "@/lib/cop";
import { priceUmbralProduct } from "@/lib/umbral-products";
import { grantUmbralProduct } from "@/lib/grants";
import { sendTelegram } from "@/lib/notify";

/**
 * 🇨🇴 Cobros en pesos (Nequi, PSE, tarjeta, botón Bancolombia) de los productos de Umbral, con
 * Wompi. SOLO SERVIDOR.
 *
 * Flujo: el servidor decide el monto (precio en dólares del producto × pesos por dólar que fija el
 * admin), guarda una fila en wompi_charges y arma el enlace firmado al checkout de Wompi. El
 * comprador paga allá. La entrega ocurre solo cuando Wompi confirma ESA transacción (aviso firmado
 * o consulta con la llave privada), con la misma referencia y el monto exacto en pesos. Cada cobro
 * se entrega una sola vez.
 *
 * Con llaves de prueba (sandbox) solo el admin puede crear cobros: un pago de prueba entrega el
 * producto de verdad, así que nadie más puede usarlo para llevarse algo gratis.
 */

export type PesosSettings = {
  enabled?: boolean;
  copPerUsd?: number;
  environment?: "sandbox" | "production";
  merchantName?: string | null;
  activatedAt?: string;
};

export type PesosChargeRow = {
  id: string;
  user_id: string;
  product: string;
  target_id: string | null;
  amount_usd: number | string;
  cop_per_usd: number;
  amount_cop: number;
  reference: string;
  environment: "sandbox" | "production";
  status: "pending" | "paid" | "declined" | "voided" | "error" | "review";
  wompi_tx_id: string | null;
  payment_method: string | null;
  created_at: string;
  paid_at: string | null;
  granted_at: string | null;
};

const SETTINGS_KEY = "wompi";
/** Por debajo de esto no vale la pena (y Wompi puede rechazarlo): se paga por PayPal. */
export const MIN_COP = 2000;

export function validRate(v: unknown): number | null {
  const n = Math.round(Number(v));
  return n >= MIN_COP_PER_USD && n <= MAX_COP_PER_USD ? n : null;
}

export async function loadPesosSettings(admin: SupabaseClient): Promise<PesosSettings> {
  const { data } = await admin.from("platform_settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  return ((data?.value as PesosSettings) || {}) as PesosSettings;
}

export async function savePesosSettings(admin: SupabaseClient, patch: PesosSettings): Promise<PesosSettings> {
  const current = await loadPesosSettings(admin);
  const value = { ...current, ...patch };
  const { error } = await admin.from("platform_settings").upsert({ key: SETTINGS_KEY, value, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  return value;
}

/**
 * ¿Se puede cobrar en pesos ahora? Llaves completas, activado por el admin, con tasa válida y en
 * el mismo ambiente con que se activó (si cambian las llaves de prueba a reales, hay que reactivar).
 */
export async function pesosReady(admin: SupabaseClient): Promise<{ settings: PesosSettings; keys: WompiKeys; rate: number } | null> {
  const keys = wompiKeys();
  if (!keys) return null;
  const settings = await loadPesosSettings(admin);
  const rate = validRate(settings.copPerUsd);
  if (!settings.enabled || !rate) return null;
  if (settings.environment !== (keys.sandbox ? "sandbox" : "production")) return null;
  return { settings, keys, rate };
}

async function isAdmin(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await admin.from("profiles").select("role").eq("id", userId).maybeSingle();
  return data?.role === "admin";
}

/** Crea el cobro y devuelve el enlace al checkout de Wompi. */
export async function startPesosCharge(
  admin: SupabaseClient,
  userId: string,
  input: { product: string; tier?: unknown; tenantId?: unknown },
  origin: string,
): Promise<{ id: string; checkoutUrl: string; amountCop: number; sandbox: boolean } | { error: string }> {
  const ready = await pesosReady(admin);
  if (!ready) return { error: "PESOS_APAGADO" };
  if (ready.keys.sandbox && !(await isAdmin(admin, userId))) return { error: "PESOS_EN_PRUEBA" };

  const price = await priceUmbralProduct(admin, userId, input);
  if ("error" in price) return price;
  const amountCop = copFromUsd(price.amount, ready.rate);
  if (amountCop < MIN_COP) return { error: "MONTO_MUY_BAJO" };

  const id = randomUUID();
  const reference = `umbral-${id}`;
  const { error } = await admin.from("wompi_charges").insert({
    id,
    user_id: userId,
    product: String(input.product).toUpperCase(),
    target_id: price.targetId,
    amount_usd: price.amount,
    cop_per_usd: ready.rate,
    amount_cop: amountCop,
    reference,
    environment: ready.keys.sandbox ? "sandbox" : "production",
  });
  if (error) {
    console.error("❌ Pesos: no se pudo guardar el cobro:", error.message);
    return { error: "DB" };
  }
  const url = checkoutUrl(ready.keys, {
    reference,
    amountInCents: amountCop * 100,
    redirectUrl: `${origin}/payment-success?pesos=${id}`,
  });
  return { id, checkoutUrl: url, amountCop, sandbox: ready.keys.sandbox };
}

/** Entrega lo comprado (una sola vez). Si falla, queda para reintentar y se avisa a Juan. */
async function deliver(admin: SupabaseClient, row: PesosChargeRow): Promise<boolean> {
  const { data: claimed } = await admin
    .from("wompi_charges")
    .update({ granted_at: new Date().toISOString() })
    .eq("id", row.id)
    .is("granted_at", null)
    .select("id")
    .maybeSingle();
  if (!claimed) return true; // ya se entregó (o la está entregando otra petición)

  const txId = row.wompi_tx_id || row.id;
  const test = row.environment === "sandbox" ? " · PRUEBA" : "";
  let ok = false;
  let reason = "";
  try {
    const r = await grantUmbralProduct(admin, {
      product: row.product,
      userId: row.user_id,
      targetId: row.target_id,
      amountUsd: Number(row.amount_usd),
      ref: `WOMPI_TX: ${txId}`,
      ledgerRef: `wompi-commission:${txId}`,
      via: `${methodLabel(row.payment_method)} · ${formatCop(row.amount_cop)}${test}`,
    });
    ok = r.ok;
    reason = r.reason || "";
  } catch (e: any) {
    ok = false;
    reason = String(e?.message || e);
  }
  if (!ok) {
    await admin.from("wompi_charges").update({ granted_at: null }).eq("id", row.id);
    await sendTelegram(
      `⚠️ *PAGO EN PESOS SIN ENTREGAR*\nCobro: ${row.id}\nProducto: ${row.product}\nMonto: ${formatCop(row.amount_cop)}\nMotivo: ${reason || "desconocido"}\nSe reintenta solo.`,
    );
  }
  return ok;
}

async function loadRow(admin: SupabaseClient, id: string): Promise<PesosChargeRow | null> {
  const { data } = await admin.from("wompi_charges").select("*").eq("id", id).maybeSingle();
  return (data as PesosChargeRow) || null;
}

/**
 * Revisa un cobro y, si Wompi lo aprobó, lo entrega. Devuelve el estado final.
 * `hint.tx`: transacción que ya viene verificada (aviso con firma válida).
 * `hint.txId`: id que llegó sin verificar (la página de regreso o un aviso con firma inválida):
 *   se consulta a Wompi con la llave privada y solo cuenta lo que Wompi responda.
 * Se puede llamar muchas veces: solo entrega una vez.
 */
export async function settlePesosCharge(
  admin: SupabaseClient,
  rowOrId: PesosChargeRow | string,
  hint: { tx?: WompiTx | null; txId?: string | null } = {},
): Promise<{ status: PesosChargeRow["status"]; delivered?: boolean }> {
  let row = typeof rowOrId === "string" ? await loadRow(admin, rowOrId) : rowOrId;
  if (!row) return { status: "error" };

  if (row.status === "paid" && row.granted_at) return { status: "paid", delivered: true };

  const keys = wompiKeys();
  let tx: WompiTx | null = hint.tx || null;
  const txId = String(tx?.id || hint.txId || row.wompi_tx_id || "");
  if (!tx && txId && keys) {
    // Con llaves de otro ambiente no se puede consultar: se deja como está hasta que vuelvan.
    if (row.environment === (keys.sandbox ? "sandbox" : "production")) {
      const r = await getTransaction(keys, txId);
      if (r.ok) tx = r.tx;
    }
  }

  if (row.status === "paid") {
    // Pagado pero sin entregar (falló antes): se reintenta.
    if (tx && txVerdict(tx, { reference: row.reference, amountInCents: row.amount_cop * 100 }) === "voided") {
      await sendTelegram(`↩️ *PAGO EN PESOS ANULADO*\nCobro: ${row.id}\nWompi lo anuló después de aprobarlo. Revisa si hay que quitar lo entregado.`);
    }
    return { status: "paid", delivered: await deliver(admin, row) };
  }

  if (!tx) return { status: row.status };
  const verdict = txVerdict(tx, { reference: row.reference, amountInCents: row.amount_cop * 100 });
  if (verdict === "foreign") return { status: row.status };

  if (verdict === "paid") {
    // Un intento rechazado puede ir seguido de uno aprobado con la misma referencia: por eso se
    // acepta pasar a pagado desde pendiente, rechazado o error (nunca desde revisión).
    const { data: won } = await admin
      .from("wompi_charges")
      .update({
        status: "paid",
        paid_at: new Date().toISOString(),
        wompi_tx_id: String(tx.id).slice(0, 80),
        payment_method: tx.payment_method_type ? String(tx.payment_method_type).slice(0, 40) : null,
      })
      .eq("id", row.id)
      .in("status", ["pending", "declined", "error"])
      .select("*")
      .maybeSingle();
    row = (won as PesosChargeRow) || (await loadRow(admin, row.id)) || row;
    if (row.status !== "paid") return { status: row.status };
    return { status: "paid", delivered: await deliver(admin, row) };
  }

  if (verdict === "mismatch") {
    const { data: flagged } = await admin
      .from("wompi_charges")
      .update({ status: "review", wompi_tx_id: String(tx.id).slice(0, 80) })
      .eq("id", row.id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    if (flagged) {
      await sendTelegram(
        `🔎 *PAGO EN PESOS PARA REVISAR*\nCobro: ${row.id}\nProducto: ${row.product}\nEsperado: ${formatCop(row.amount_cop)}\nWompi reporta otro monto o moneda (${tx.amount_in_cents / 100} ${tx.currency}). No se entregó.`,
      );
    }
    return { status: "review" };
  }

  if (verdict === "declined" || verdict === "voided" || verdict === "error") {
    await admin
      .from("wompi_charges")
      .update({
        status: verdict,
        wompi_tx_id: String(tx.id).slice(0, 80),
        payment_method: tx.payment_method_type ? String(tx.payment_method_type).slice(0, 40) : null,
      })
      .eq("id", row.id)
      .eq("status", "pending");
    return { status: row.status === "pending" ? verdict : row.status };
  }

  // Sigue pendiente (PSE o Nequi esperando confirmación): se guarda el id para volver a preguntar.
  if (!row.wompi_tx_id) {
    await admin.from("wompi_charges").update({ wompi_tx_id: String(tx.id).slice(0, 80) }).eq("id", row.id).is("wompi_tx_id", null);
  }
  return { status: "pending" };
}
