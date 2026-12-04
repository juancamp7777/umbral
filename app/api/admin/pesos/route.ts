import { NextRequest, NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { serviceSupabase, userFromRequest } from "@/lib/live-server";
import { getMerchant, wompiKeys, wompiKeyStatus } from "@/lib/wompi";
import { loadPesosSettings, savePesosSettings, validRate, type PesosSettings } from "@/lib/pesos-payments";
import { DEFAULT_COP_PER_USD } from "@/lib/cop";

export const dynamic = "force-dynamic";

/**
 * 🛠️ Activar los cobros en pesos con Wompi (solo el admin).
 * GET  → llaves puestas (sin mostrarlas), ambiente, estado, pesos por dólar y la URL de avisos.
 * POST { action: "activate", copPerUsd } → comprueba la llave pública con Wompi y deja todo activo.
 * POST { action: "rate", copPerUsd }     → cambia los pesos por dólar.
 * POST { action: "disable" }             → apaga los cobros en pesos (el botón deja de verse).
 */

const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";

async function requireAdmin(req: NextRequest): Promise<User | null> {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return null;
  if (user.id === ADMIN_ID) return user;
  const { data } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return data?.role === "admin" ? user : null;
}

function publicView(s: PesosSettings) {
  return {
    enabled: !!s.enabled,
    copPerUsd: validRate(s.copPerUsd) || DEFAULT_COP_PER_USD,
    environment: s.environment || null,
    merchantName: s.merchantName || null,
    activatedAt: s.activatedAt || null,
  };
}

function eventsUrl(req: NextRequest): string {
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
  return `${origin}/api/webhooks/wompi`;
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "SOLO_ADMIN" }, { status: 403 });
  const settings = await loadPesosSettings(serviceSupabase());
  return NextResponse.json({ keys: wompiKeyStatus(), settings: publicView(settings), eventsUrl: eventsUrl(req) });
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin(req))) return NextResponse.json({ error: "SOLO_ADMIN" }, { status: 403 });
  const admin = serviceSupabase();
  const body = await req.json().catch(() => ({}));
  const action = String(body?.action || "");

  if (action === "disable") {
    const s = await savePesosSettings(admin, { enabled: false });
    return NextResponse.json({ ok: true, settings: publicView(s) });
  }

  const rate = validRate(body?.copPerUsd);
  if (!rate) return NextResponse.json({ error: "TASA_INVALIDA" }, { status: 400 });

  if (action === "rate") {
    const s = await savePesosSettings(admin, { copPerUsd: rate });
    return NextResponse.json({ ok: true, settings: publicView(s) });
  }

  if (action === "activate") {
    const keys = wompiKeys();
    if (!keys) {
      const k = wompiKeyStatus();
      return NextResponse.json({ error: k.mixed ? "LLAVES_MEZCLADAS" : k.badFormat ? "LLAVES_RARAS" : "FALTAN_LLAVES" }, { status: 400 });
    }
    // La tabla de cobros tiene que existir antes de mostrar el botón (si no, cada cobro fallaría).
    const { error: tableError } = await admin.from("wompi_charges").select("id").limit(1);
    if (tableError) return NextResponse.json({ error: "FALTA_LA_TABLA" }, { status: 500 });
    const merchant = await getMerchant(keys);
    if (!merchant.ok) {
      return NextResponse.json({ error: merchant.status === 0 ? "WOMPI_NO_RESPONDE" : "LLAVE_PUBLICA_RECHAZADA", status: merchant.status }, { status: 502 });
    }
    const saved = await savePesosSettings(admin, {
      enabled: true,
      copPerUsd: rate,
      environment: keys.sandbox ? "sandbox" : "production",
      merchantName: merchant.name,
      activatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, settings: publicView(saved) });
  }

  return NextResponse.json({ error: "ACCION_INVALIDA" }, { status: 400 });
}
