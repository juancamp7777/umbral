import { NextRequest, NextResponse } from "next/server";
import { isUuid, rateLimited, serviceSupabase, userFromRequest } from "@/lib/live-server";
import { settlePesosCharge, type PesosChargeRow } from "@/lib/pesos-payments";

export const dynamic = "force-dynamic";

/**
 * 🇨🇴 ¿Ya se pagó mi cobro en pesos? Lo preguntan el botón que espera el pago y la página a la que
 * vuelve el comprador desde Wompi (que trae el id de la transacción). El servidor consulta a Wompi
 * con la llave privada y, si está aprobado, entrega lo comprado en ese momento.
 */
export async function POST(req: NextRequest) {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return NextResponse.json({ error: "NO_AUTENTICADO" }, { status: 401 });
  if (rateLimited(`pesos-status:${user.id}`, 40, 60_000)) {
    return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const id = String(body?.id || "");
  if (!isUuid(id)) return NextResponse.json({ error: "COBRO_INVALIDO" }, { status: 400 });
  const txId = typeof body?.txId === "string" && /^[A-Za-z0-9-]{6,80}$/.test(body.txId) ? body.txId : null;

  const { data: row } = await admin.from("wompi_charges").select("*").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!row) return NextResponse.json({ error: "COBRO_NO_EXISTE" }, { status: 404 });

  const result = await settlePesosCharge(admin, row as PesosChargeRow, { txId });
  return NextResponse.json({ status: result.status, delivered: result.delivered ?? null, product: (row as PesosChargeRow).product });
}
