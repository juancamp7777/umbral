import { NextResponse } from "next/server";
import {
  LIVEKIT_WS_URL,
  createJoinToken,
  getRoomState,
  liveKitConfigured,
  roomAccess,
  serviceSupabase,
  userFromRequest,
} from "@/lib/live-server";
import { cleanLang } from "@/lib/live-translate";

export const dynamic = "force-dynamic";

/**
 * 🎟️ Pase para entrar a la sala en vivo de una comunidad.
 * Exige sesión y acceso a la comunidad; la identidad es el id del usuario (no un nombre
 * enviado por el navegador) y los permisos dependen de si es profe o alumno.
 */
export async function POST(req: Request) {
  try {
    if (!liveKitConfigured()) {
      return NextResponse.json({ error: "SALA_NO_CONFIGURADA" }, { status: 503 });
    }
    const supabase = serviceSupabase();
    const user = await userFromRequest(req, supabase);
    if (!user) return NextResponse.json({ error: "NO_AUTORIZADO" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const room = String(body?.room || "");
    const access = await roomAccess(supabase, user, room);
    if (!access.ok) {
      return NextResponse.json({ error: access.reason }, { status: access.reason === "NO_ACCESS" ? 403 : 404 });
    }

    const state = await getRoomState(room);
    // Idiomas elegidos en la entrada: "quiero escuchar en" (lang) y "hablo en" (speak).
    const lang = cleanLang(body?.lang) || "es";
    const speak = cleanLang(body?.speak) || lang;
    const token = await createJoinToken({
      roomName: room,
      identity: user.id,
      name: access.name,
      role: access.role,
      classroom: state.classroom,
      lang,
      speak,
    });

    return NextResponse.json(
      {
        token,
        serverUrl: LIVEKIT_WS_URL,
        role: access.role,
        name: access.name,
        identity: user.id,
        ownerId: access.community.owner_id,
        kind: access.kind,
        title: access.title,
        communityId: access.communityId,
        eventId: access.eventId,
        classroom: state.classroom,
        recordingId: state.recordingId,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error: any) {
    console.error("❌ Sala en vivo: no se pudo crear el pase:", error?.message);
    return NextResponse.json({ error: "ERROR_INTERNO" }, { status: 500 });
  }
}
