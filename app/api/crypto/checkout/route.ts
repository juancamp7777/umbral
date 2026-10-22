import { NextRequest, NextResponse } from "next/server";
import { rateLimited, serviceSupabase, userFromRequest } from "@/lib/live-server";
import { CRYPTO_PRODUCTS, cryptoReady, startCryptoCharge, type CryptoProduct } from "@/lib/crypto-payments";

export const dynamic = "force-dynamic";

/**
 * 🪙 Pagar con cripto un producto de Umbral.
 * GET  → ¿está activo? (para mostrar o no el botón).
 * POST → { product, tier?, tenantId? } crea el cobro con el monto que decide el servidor y
 *        devuelve la página de pago de Helio.
 */
export async function GET() {
  const ready = await cryptoReady(serviceSupabase()).catch(() => null);
  return NextResponse.json(
    { enabled: !!ready, currency: ready?.currency || null, chain: ready?.chain || null },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return NextResponse.json({ error: "NO_AUTENTICADO" }, { status: 401 });
  if (rateLimited(`crypto-charge:${user.id}`, 6, 10 * 60_000)) {
    return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const product = String(body?.product || "").toUpperCase() as CryptoProduct;
  if (!CRYPTO_PRODUCTS.includes(product)) return NextResponse.json({ error: "PRODUCTO_INVALIDO" }, { status: 400 });

  const origin = new URL(req.url).origin;
  const result = await startCryptoCharge(admin, user.id, { product, tier: body?.tier, tenantId: body?.tenantId }, origin);
  if ("error" in result) {
    const status = result.error === "CRIPTO_APAGADO" ? 503 : result.error === "HELIO_NO_RESPONDE" ? 502 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json(result);
}
