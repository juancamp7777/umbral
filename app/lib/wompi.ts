import { createHash, timingSafeEqual } from "crypto";

/**
 * 🇨🇴 Wompi (la pasarela de Bancolombia): cobros en pesos con Nequi, PSE, tarjeta y botón
 * Bancolombia. SOLO SERVIDOR.
 *
 * Las cuatro llaves salen de Vercel y se copian del panel de Wompi:
 *   WOMPI_PUBLIC_KEY        pub_test_… (pruebas) o pub_prod_… (real)
 *   WOMPI_PRIVATE_KEY       prv_test_… o prv_prod_…   (para consultar transacciones)
 *   WOMPI_EVENTS_SECRET     secreto de eventos         (para verificar los avisos)
 *   WOMPI_INTEGRITY_SECRET  secreto de integridad      (para firmar el monto de cada cobro)
 * Con llaves de prueba todo va al sandbox de Wompi y no se mueve plata.
 *
 * Documentación: https://docs.wompi.co/en/docs/colombia/widget-checkout-web/,
 * https://docs.wompi.co/en/docs/colombia/eventos/ y https://docs.wompi.co/en/docs/colombia/transacciones/
 */

export const WOMPI_CHECKOUT_URL = "https://checkout.wompi.co/p/";
const TIMEOUT_MS = 10_000;

export type WompiKeys = {
  publicKey: string;
  privateKey: string;
  eventsSecret: string;
  integritySecret: string;
  sandbox: boolean;
};

function env(name: string): string {
  return (process.env[name] || "").trim();
}

/** Qué llaves están puestas y de qué ambiente son (para el panel del admin; nunca devuelve valores). */
export function wompiKeyStatus() {
  const pub = env("WOMPI_PUBLIC_KEY");
  const prv = env("WOMPI_PRIVATE_KEY");
  const environment = pub.startsWith("pub_test_") ? "sandbox" : pub.startsWith("pub_prod_") ? "production" : null;
  const privateEnvironment = prv.startsWith("prv_test_") ? "sandbox" : prv.startsWith("prv_prod_") ? "production" : null;
  return {
    public: !!pub,
    private: !!prv,
    events: !!env("WOMPI_EVENTS_SECRET"),
    integrity: !!env("WOMPI_INTEGRITY_SECRET"),
    environment: environment as "sandbox" | "production" | null,
    // La pública y la privada tienen que ser del mismo ambiente (las dos de prueba o las dos reales).
    mixed: !!environment && !!privateEnvironment && environment !== privateEnvironment,
    badFormat: (!!pub && !environment) || (!!prv && !privateEnvironment),
  };
}

/** Las cuatro llaves, si están completas y son del mismo ambiente. Si no, null. */
export function wompiKeys(): WompiKeys | null {
  const s = wompiKeyStatus();
  if (!s.public || !s.private || !s.events || !s.integrity || s.mixed || s.badFormat || !s.environment) return null;
  return {
    publicKey: env("WOMPI_PUBLIC_KEY"),
    privateKey: env("WOMPI_PRIVATE_KEY"),
    eventsSecret: env("WOMPI_EVENTS_SECRET"),
    integritySecret: env("WOMPI_INTEGRITY_SECRET"),
    sandbox: s.environment === "sandbox",
  };
}

export function wompiApiBase(sandbox: boolean): string {
  return sandbox ? "https://sandbox.wompi.co/v1" : "https://production.wompi.co/v1";
}

/** Firma de integridad del checkout: SHA256(referencia + monto en centavos + moneda + secreto). */
export function integritySignature(reference: string, amountInCents: number, currency: string, secret: string): string {
  return createHash("sha256").update(`${reference}${amountInCents}${currency}${secret}`).digest("hex");
}

function pathValue(obj: any, path: string): unknown {
  return path.split(".").reduce((o: any, k) => (o === null || o === undefined ? undefined : o[k]), obj);
}

/**
 * Checksum de un aviso de Wompi: los valores de `signature.properties` (rutas dentro de `data`, en
 * ese orden) + `timestamp` + secreto de eventos, en SHA256. Las propiedades se leen de cada aviso:
 * Wompi dice que pueden cambiar.
 */
export function eventChecksum(event: any, eventsSecret: string): string | null {
  const props = event?.signature?.properties;
  const ts = event?.timestamp;
  if (!Array.isArray(props) || props.length === 0 || ts === undefined || ts === null || ts === "") return null;
  const values = props.map((p: unknown) => {
    const v = pathValue(event?.data, String(p));
    return v === undefined || v === null ? "" : String(v);
  });
  return createHash("sha256").update(`${values.join("")}${ts}${eventsSecret}`).digest("hex");
}

/** ¿El aviso viene de verdad de Wompi? Compara en tiempo constante con la cabecera (o el cuerpo). */
export function verifyEvent(event: any, headerChecksum: string | null, eventsSecret: string): boolean {
  const expected = eventChecksum(event, eventsSecret);
  const got = String(headerChecksum || event?.signature?.checksum || "").trim().toLowerCase();
  if (!expected || !/^[0-9a-f]{64}$/.test(got)) return false;
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(got, "hex"));
}

/** Enlace firmado al checkout de Wompi (ahí el comprador elige Nequi, PSE, tarjeta…). */
export function checkoutUrl(keys: WompiKeys, input: { reference: string; amountInCents: number; redirectUrl: string }): string {
  const params = new URLSearchParams({
    "public-key": keys.publicKey,
    currency: "COP",
    "amount-in-cents": String(input.amountInCents),
    reference: input.reference,
    "signature:integrity": integritySignature(input.reference, input.amountInCents, "COP", keys.integritySecret),
    "redirect-url": input.redirectUrl,
  });
  return `${WOMPI_CHECKOUT_URL}?${params.toString()}`;
}

export type WompiTx = {
  id: string;
  reference: string;
  amount_in_cents: number;
  currency: string;
  status: string;
  payment_method_type?: string | null;
};

/** Consulta una transacción con la llave privada (Wompi ya no la responde con la pública). */
export async function getTransaction(keys: WompiKeys, txId: string): Promise<{ ok: boolean; status: number; tx: WompiTx | null }> {
  if (!/^[A-Za-z0-9-]{6,80}$/.test(txId)) return { ok: false, status: 400, tx: null };
  try {
    const res = await fetch(`${wompiApiBase(keys.sandbox)}/transactions/${encodeURIComponent(txId)}`, {
      headers: { Authorization: `Bearer ${keys.privateKey}` },
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = await res.json().catch(() => null);
    return { ok: res.ok && !!body?.data, status: res.status, tx: (body?.data as WompiTx) || null };
  } catch {
    return { ok: false, status: 0, tx: null };
  }
}

/** Datos públicos del comercio (sirve para comprobar que la llave pública es válida y de qué ambiente). */
export async function getMerchant(keys: WompiKeys): Promise<{ ok: boolean; status: number; name: string | null }> {
  try {
    const res = await fetch(`${wompiApiBase(keys.sandbox)}/merchants/${encodeURIComponent(keys.publicKey)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = await res.json().catch(() => null);
    const name = body?.data?.name || body?.data?.legal_name || null;
    return { ok: res.ok && !!body?.data, status: res.status, name: name ? String(name).slice(0, 120) : null };
  } catch {
    return { ok: false, status: 0, name: null };
  }
}

export type TxVerdict = "paid" | "declined" | "voided" | "error" | "pending" | "mismatch" | "foreign";

/**
 * Qué significa una transacción de Wompi para un cobro nuestro.
 * "foreign": es de otra referencia (no es de este cobro). "mismatch": es de este cobro pero el
 * monto o la moneda no coinciden (no se entrega; se revisa a mano).
 */
export function txVerdict(tx: WompiTx | null, expected: { reference: string; amountInCents: number }): TxVerdict {
  if (!tx) return "pending";
  if (String(tx.reference) !== expected.reference) return "foreign";
  if (String(tx.currency) !== "COP" || Number(tx.amount_in_cents) !== expected.amountInCents) return "mismatch";
  switch (String(tx.status)) {
    case "APPROVED":
      return "paid";
    case "DECLINED":
      return "declined";
    case "VOIDED":
      return "voided";
    case "ERROR":
      return "error";
    default:
      return "pending";
  }
}

/** Nombre corto del medio de pago para los avisos ("Nequi", "PSE", "Tarjeta"…). */
export function methodLabel(type: string | null | undefined): string {
  const t = String(type || "").toUpperCase();
  if (t === "NEQUI") return "Nequi";
  if (t === "PSE") return "PSE";
  if (t === "CARD") return "Tarjeta";
  if (t === "BANCOLOMBIA_TRANSFER") return "Botón Bancolombia";
  if (t === "BANCOLOMBIA_QR") return "QR Bancolombia";
  if (t === "DAVIPLATA") return "Daviplata";
  return t ? t.charAt(0) + t.slice(1).toLowerCase() : "Wompi";
}
