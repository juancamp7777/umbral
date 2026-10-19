import { NextResponse } from "next/server";
import { TrackSource } from "livekit-server-sdk";
import {
  getRoomState,
  isHostParticipant,
  liveKitConfigured,
  memberPermission,
  roomAccess,
  roomService,
  serviceSupabase,
  setRoomState,
  userFromRequest,
} from "@/lib/live-server";

export const dynamic = "force-dynamic";

/**
 * 🎛️ Controles del profe en la sala en vivo: silenciar a alguien o a todos, sacar a alguien,
 * bajar una mano, "modo clase" (solo habla el profe y a quien él le dé la palabra) y terminar la clase.
 * Solo el dueño de la comunidad (o un admin) puede usarlos; lo verifica el servidor.
 */
export async function POST(req: Request) {
  try {
    if (!liveKitConfigured()) return NextResponse.json({ error: "SALA_NO_CONFIGURADA" }, { status: 503 });
    const supabase = serviceSupabase();
    const user = await userFromRequest(req, supabase);
    if (!user) return NextResponse.json({ error: "NO_AUTORIZADO" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const room = String(body?.room || "");
    const access = await roomAccess(supabase, user, room);
    if (!access.ok) return NextResponse.json({ error: access.reason }, { status: 403 });
    if (access.role !== "host") return NextResponse.json({ error: "SOLO_EL_PROFE" }, { status: 403 });

    const svc = roomService();
    const action = String(body?.action || "");
    const identity = typeof body?.identity === "string" ? body.identity : "";
    if (["mute", "remove", "allow_speak", "lower_hand"].includes(action) && (!identity || identity === user.id)) {
      return NextResponse.json({ error: "PARTICIPANTE_INVALIDO" }, { status: 400 });
    }

    const muteMic = async (who: string) => {
      const p = await svc.getParticipant(room, who);
      for (const t of p.tracks || []) {
        if (t.source === TrackSource.MICROPHONE && !t.muted) await svc.mutePublishedTrack(room, who, t.sid, true);
      }
    };

    switch (action) {
      case "mute":
        await muteMic(identity);
        break;
      case "mute_all": {
        const people = await svc.listParticipants(room);
        for (const p of people) {
          if (p.identity !== user.id && !isHostParticipant(p)) await muteMic(p.identity).catch(() => {});
        }
        break;
      }
      case "remove":
        await svc.removeParticipant(room, identity);
        break;
      case "lower_hand":
        await svc.updateParticipant(room, identity, { attributes: { hand: "0" } });
        break;
      case "allow_speak": {
        const allowed = body?.allowed === true;
        await svc.updateParticipant(room, identity, { permission: memberPermission(allowed), attributes: { hand: "0" } });
        break;
      }
      case "classroom": {
        const enabled = body?.enabled === true;
        await setRoomState(room, { classroom: enabled });
        const people = await svc.listParticipants(room);
        for (const p of people) {
          if (p.identity === user.id || isHostParticipant(p)) continue;
          await svc.updateParticipant(room, p.identity, { permission: memberPermission(!enabled) }).catch(() => {});
        }
        break;
      }
      case "end": {
        const state = await getRoomState(room);
        if (state.recordingId) return NextResponse.json({ error: "DETEN_LA_GRABACION" }, { status: 409 });
        await svc.deleteRoom(room);
        break;
      }
      default:
        return NextResponse.json({ error: "ACCION_DESCONOCIDA" }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    console.error("❌ Moderación en vivo:", error?.message);
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
