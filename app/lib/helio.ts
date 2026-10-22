/**
 * 🪙 Cliente de Helio (MoonPay Commerce), solo servidor.
 *
 * Umbral cobra con cripto creando un "cobro" (charge) por compra sobre un enlace de pago
 * propio con precio variable. El monto lo pone el servidor; el comprador paga en la página de
 * Helio y el servidor confirma el pago preguntándole a Helio por ese cobro (nunca se confía en
 * el navegador ni en el cuerpo de un webhook).
 *
 * Llaves (Vercel, Production): HELIO_API_KEY (la pública) y HELIO_API_SECRET (la secreta).
 * Montos: Helio los maneja en unidades mínimas de la moneda de precio; el dólar (USD) usa 6
 * decimales, así que US$29 = "29000000".
 */

const API = "https://api.hel.io/v1";
const TIMEOUT_MS = 10_000;
const USD_DECIMALS = 6;

export type HelioResult<T = any> = { ok: boolean; status: number; body: T };

export function helioKeys(): { pub: string; secret: string } | null {
  const pub = (process.env.HELIO_API_KEY || "").trim();
  const secret = (process.env.HELIO_API_SECRET || "").trim();
  return pub && secret ? { pub, secret } : null;
}

async function helio<T = any>(path: string, init: { method?: string; body?: unknown } = {}): Promise<HelioResult<T>> {
  const keys = helioKeys();
  if (!keys) return { ok: false, status: 0, body: { message: "SIN_LLAVES" } as any };
  const url = `${API}${path}${path.includes("?") ? "&" : "?"}apiKey=${encodeURIComponent(keys.pub)}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: init.method || "GET",
      headers: {
        Authorization: `Bearer ${keys.secret}`,
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: ctrl.signal,
      cache: "no-store",
    });
    const text = await res.text();
    let body: any = {};
    try {
      body = text ? JSON.parse(text) : {};
    } catch {
      body = { message: text.slice(0, 200) };
    }
    return { ok: res.ok, status: res.status, body };
  } catch (e: any) {
    return { ok: false, status: 0, body: { message: e?.name === "AbortError" ? "TIEMPO_AGOTADO" : String(e?.message || e) } as any };
  } finally {
    clearTimeout(timer);
  }
}

/** Dólares → unidades mínimas de USD en Helio (6 decimales), sin errores de coma flotante. */
export function usdToUnits(usd: number): string {
  return String(Math.round(usd * 100) * 10 ** (USD_DECIMALS - 2));
}

/** Unidades mínimas de USD → dólares. */
export function unitsToUsd(units: unknown): number {
  const n = Number(units);
  return Number.isFinite(n) ? n / 10 ** USD_DECIMALS : NaN;
}

/** Token de un cobro: el último tramo de su página (https://app.hel.io/charge/<token>). */
export function tokenFromPageUrl(pageUrl: string): string | null {
  try {
    const last = new URL(pageUrl).pathname.split("/").filter(Boolean).pop() || "";
    return /^[A-Za-z0-9-]{8,80}$/.test(last) ? last : null;
  } catch {
    return null;
  }
}

export type HelioWallet = { id: string; publicKey: string; blockchainEngineType: string; walletCategory?: string; name?: string };
export type HelioCurrency = {
  id: string;
  symbol: string;
  decimals: number;
  type?: string;
  features?: string[];
  blockchain?: { symbol?: string; name?: string; engine?: { type?: string } } | null;
};

export function listWallets() {
  return helio<HelioWallet[]>("/wallet/all");
}

export function listCurrencies() {
  return helio<HelioCurrency[]>("/currency/all");
}

/** Elige con qué moneda recibir en esa billetera: USDC en una red barata si se puede. */
export function pickRecipientCurrency(wallet: HelioWallet, currencies: HelioCurrency[]): HelioCurrency | null {
  const engine = String(wallet.blockchainEngineType || "").toUpperCase();
  const usable = currencies.filter(
    (c) => (c.features || []).includes("PAYMENT_RECIPIENT") && String(c.blockchain?.engine?.type || "").toUpperCase() === engine,
  );
  const preference = ["BASE", "POLYGON", "SOL", "ETH"];
  for (const symbol of ["USDC", "USDT"]) {
    for (const chain of preference) {
      const hit = usable.find((c) => c.symbol === symbol && String(c.blockchain?.symbol || "").toUpperCase() === chain);
      if (hit) return hit;
    }
  }
  return usable.find((c) => c.symbol === "USDC") || null;
}

export function usdPricingCurrency(currencies: HelioCurrency[]): HelioCurrency | null {
  return currencies.find((c) => c.symbol === "USD" && String(c.type || "").toUpperCase() === "FIAT") || null;
}

/** Enlace de pago propio de Umbral, con precio variable (cada cobro pone su monto). */
export function createDynamicPaylink(input: {
  walletId: string;
  recipientCurrencyId: string;
  pricingCurrencyId: string;
  redirectUrl: string;
}) {
  return helio<{ id?: string; _id?: string; message?: string }>("/paylink/create/api-key", {
    method: "POST",
    body: {
      template: "OTHER",
      name: "Umbral",
      description: "Pagos de Umbral",
      price: usdToUnits(1),
      pricingCurrency: input.pricingCurrencyId,
      dynamic: true,
      features: { canSwapTokens: true, shouldRedirectOnSuccess: true },
      recipients: [{ walletId: input.walletId, currencyId: input.recipientCurrencyId }],
      redirectUrl: input.redirectUrl,
      redirectTimeout: 3,
    },
  });
}

/** Crea un cobro por el monto exacto. `ref` es el id del cobro en Umbral (viaja en additionalJSON). */
export async function createCharge(input: { paylinkId: string; amountUsd: number; ref: string; expiresAt: Date; successUrl?: string }) {
  const res = await helio<{ id?: string; pageUrl?: string; message?: string }>("/charge/api-key", {
    method: "POST",
    body: {
      paymentRequestId: input.paylinkId,
      requestAmount: usdToUnits(input.amountUsd),
      expiresAt: input.expiresAt.toISOString(),
      ...(input.successUrl ? { successRedirectUrl: input.successUrl } : {}),
      prepareRequestBody: { customerDetails: { additionalJSON: JSON.stringify({ ref: input.ref }) } },
    },
  });
  const pageUrl = typeof res.body?.pageUrl === "string" ? res.body.pageUrl : "";
  const token = pageUrl ? tokenFromPageUrl(pageUrl) : null;
  return { ...res, charge: res.ok && token ? { id: String(res.body?.id || ""), pageUrl, token } : null };
}

/** Lee un cobro (con su transacción, si ya la hay). */
export function getCharge(token: string) {
  return helio<any>(`/charge/${encodeURIComponent(token)}`);
}

export function expireCharge(token: string) {
  return helio<any>(`/charge/api-key/${encodeURIComponent(token)}/expire`, { method: "POST" });
}

/** Avisos de pago de Helio para el enlace de Umbral (llegan a /api/webhooks/helio). */
export function createPaylinkWebhook(paylinkId: string, targetUrl: string) {
  return helio<{ id?: string; sharedToken?: string; message?: string }>("/webhook/paylink/transaction", {
    method: "POST",
    body: { paylinkId, targetUrl, events: ["CREATED"] },
  });
}

export type ChargeVerdict = "paid" | "pending" | "expired" | "mismatch" | "unknown";

/**
 * ¿Ese cobro de Helio está pagado y es el que creamos? Revisa que sea de nuestro enlace, que
 * el monto sea el que pusimos y que la transacción haya salido bien.
 */
export function chargeVerdict(charge: any, expected: { paylinkId: string; amountUsd: number }, now = Date.now()): ChargeVerdict {
  if (!charge || typeof charge !== "object") return "unknown";
  const tx = charge.paylinkTx || null;
  const status = String(tx?.meta?.transactionStatus || "").toUpperCase();
  const paylinkId = String(charge.paylink?.id || tx?.paylinkId || "");
  const amount = unitsToUsd(charge.pricingCurrencyRequestAmount ?? charge.requestAmount);
  const amountOk = Number.isFinite(amount) && Math.abs(amount - expected.amountUsd) < 0.01;
  if (tx && (status === "SUCCESS" || status === "SETTLED")) {
    return amountOk && paylinkId === expected.paylinkId ? "paid" : "mismatch";
  }
  const expires = Date.parse(String(charge.expiresAt || ""));
  if (!tx && Number.isFinite(expires) && expires < now) return "expired";
  // Sin transacción, o una que falló o se canceló: todavía se puede pagar.
  return "pending";
}
