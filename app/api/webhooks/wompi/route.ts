import { NextRequest, NextResponse } from "next/server";
import { rateLimited, serviceSupabase } from "@/lib/live-server";
import { verifyEvent, wompiKeys, type WompiTx } from "@/lib/wompi";
import { settlePesosCharge, type PesosChargeRow } from "@/lib/pesos-payments";

export const dynamic = "force-dynamic";

/**
 * 🇨🇴 Avisos de Wompi (evento transaction.updated). La URL que se pone en el panel de Wompi es
 * https://umbral.network/api/webhooks/wompi (una para pruebas y otra para producción, la misma).
 *
 * Con firma válida (checksum con el secreto de eventos) se usa la transacción del aviso.
 * Con firma inválida no se confía en nada de lo que trae: solo se toma el id y se le pregunta a
 * Wompi con la llave privada. Así un aviso falso nunca entrega nada.
 * Wompi reintenta si no recibe 200, así que a todo lo que no es nuestro se le responde 200.
 */
export async function POST(req: NextRequest) {
  const keys = wompiKeys();
  if (!keys) return NextResponse.json({ error: "PESOS_SIN_LLAVES" }, { status: 503 });

  const raw = await req.text();
  let event: any = null;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "JSON_INVALIDO" }, { status: 400 });
  }
  if (event?.event !== "transaction.updated") return NextResponse.json({ received: true });

  const signed = verifyEvent(event, req.headers.get("x-event-checksum"), keys.eventsSecret);
  if (!signed) {
    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "sin-ip";
    if (rateLimited(`wompi-unsigned:${ip}`, 20, 60_000)) return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
    console.warn("⚠️ Aviso de Wompi con firma que no coincide: se consulta la transacción antes de creerle.");
  }

  const tx = event?.data?.transaction as WompiTx | undefined;
  const reference = String(tx?.reference || "");
  const txId = String(tx?.id || "");
  if (!reference.startsWith("umbral-") || !txId) return NextResponse.json({ received: true });

  const admin = serviceSupabase();
  const { data: row } = await admin.from("wompi_charges").select("*").eq("reference", reference).maybeSingle();
  if (!row) return NextResponse.json({ received: true });

  const result = await settlePesosCharge(admin, row as PesosChargeRow, signed ? { tx } : { txId });
  return NextResponse.json({ received: true, status: result.status });
}
