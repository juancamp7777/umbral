import { NextRequest, NextResponse } from "next/server";
import { rateLimited, serviceSupabase, userFromRequest } from "@/lib/live-server";
import { pesosReady, startPesosCharge } from "@/lib/pesos-payments";
import { isUmbralProduct } from "@/lib/umbral-products";

export const dynamic = "force-dynamic";

/**
 * 🇨🇴 Pagar en pesos (Nequi, PSE, tarjeta) un producto de Umbral.
 * GET  → ¿está activo?, pesos por dólar (para mostrar el precio en pesos) y si está en pruebas.
 * POST → { product, tier?, tenantId? } crea el cobro con el monto que decide el servidor y
 *        devuelve el enlace firmado al checkout de Wompi.
 */
export async function GET() {
  const ready = await pesosReady(serviceSupabase()).catch(() => null);
  return NextResponse.json(
    { enabled: !!ready, copPerUsd: ready?.rate || null, sandbox: ready ? ready.keys.sandbox : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return NextResponse.json({ error: "NO_AUTENTICADO" }, { status: 401 });
  if (rateLimited(`pesos-charge:${user.id}`, 6, 10 * 60_000)) {
    return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const product = String(body?.product || "").toUpperCase();
  if (!isUmbralProduct(product)) return NextResponse.json({ error: "PRODUCTO_INVALIDO" }, { status: 400 });

  const origin = new URL(req.url).origin;
  const result = await startPesosCharge(admin, user.id, { product, tier: body?.tier, tenantId: body?.tenantId }, origin);
  if ("error" in result) {
    const status = result.error === "PESOS_APAGADO" ? 503 : result.error === "PESOS_EN_PRUEBA" ? 403 : result.error === "DB" ? 500 : 400;
    return NextResponse.json({ error: result.error }, { status });
  }
  return NextResponse.json(result);
}
