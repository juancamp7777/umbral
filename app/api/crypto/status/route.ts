import { NextRequest, NextResponse } from "next/server";
import { isUuid, rateLimited, serviceSupabase, userFromRequest } from "@/lib/live-server";
import { settleCryptoCharge, type CryptoChargeRow } from "@/lib/crypto-payments";

export const dynamic = "force-dynamic";

/**
 * 🪙 ¿Ya se pagó mi cobro con cripto? Lo pregunta la página que espera el pago (y "Mis compras").
 * El servidor le pregunta a Helio y, si está pagado, entrega lo comprado en ese momento.
 */
export async function POST(req: NextRequest) {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return NextResponse.json({ error: "NO_AUTENTICADO" }, { status: 401 });
  if (rateLimited(`crypto-status:${user.id}`, 40, 60_000)) {
    return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const id = String(body?.id || "");
  if (!isUuid(id)) return NextResponse.json({ error: "COBRO_INVALIDO" }, { status: 400 });

  const { data: row } = await admin.from("crypto_charges").select("*").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!row) return NextResponse.json({ error: "COBRO_NO_EXISTE" }, { status: 404 });

  const result = await settleCryptoCharge(admin, row as CryptoChargeRow);
  return NextResponse.json({ status: result.status, delivered: result.delivered ?? null, product: (row as CryptoChargeRow).product });
}
