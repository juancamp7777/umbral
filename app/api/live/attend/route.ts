import { NextResponse } from "next/server";
import { liveKitConfigured, rateLimited, roomAccess, roomService, serviceSupabase, userFromRequest } from "@/lib/live-server";

export const dynamic = "force-dynamic";

/** Minutos dentro de la sala para que una clase cuente como asistida. */
const MIN_MINUTES = 10;

/**
 * 🎧 Asistencia a una clase en vivo. El navegador avisa; el SERVIDOR comprueba con LiveKit que la
 * persona de verdad está en la sala desde hace al menos 10 minutos. Recién ahí cuenta: 50 de
 * energía (una vez por clase y día), avanza la medalla "Asistente" y activa su invitación si
 * llegó con un enlace.
 */
export async function POST(req: Request) {
  try {
    if (!liveKitConfigured()) return NextResponse.json({ error: "SALA_NO_CONFIGURADA" }, { status: 503 });
    const supabase = serviceSupabase();
    const user = await userFromRequest(req, supabase);
    if (!user) return NextResponse.json({ error: "NO_AUTORIZADO" }, { status: 401 });
    if (rateLimited(`attend:${user.id}`, 6, 10 * 60_000)) {
      return NextResponse.json({ error: "DEMASIADO_RAPIDO" }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const room = String(body?.room || "");
    const access = await roomAccess(supabase, user, room);
    if (!access.ok) return NextResponse.json({ error: access.reason }, { status: 403 });

    let joinedAtSec = 0;
    try {
      const info: any = await roomService().getParticipant(room, user.id);
      joinedAtSec = Number(info?.joinedAt || 0);
    } catch {
      return NextResponse.json({ error: "NO_ESTAS_EN_LA_SALA" }, { status: 409 });
    }
    if (!joinedAtSec) return NextResponse.json({ error: "NO_ESTAS_EN_LA_SALA" }, { status: 409 });

    const minutes = Math.floor((Date.now() / 1000 - joinedAtSec) / 60);
    if (minutes < MIN_MINUTES) {
      return NextResponse.json({ ok: false, minutes, needed: MIN_MINUTES }, { status: 202 });
    }

    const { data, error } = await supabase.rpc("record_live_attendance", {
      p_user: user.id,
      p_room: room,
      p_community: access.communityId,
      p_minutes: minutes,
    });
    if (error) return NextResponse.json({ error: "NO_SE_PUDO_REGISTRAR" }, { status: 500 });
    return NextResponse.json({ ok: true, minutes, first: !!(data as any)?.new });
  } catch {
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
