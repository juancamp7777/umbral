import { NextResponse } from "next/server";
import { isUuid, rateLimited, roomAccess, serviceSupabase, userFromRequest } from "@/lib/live-server";
import { cleanLang, translateForRoom } from "@/lib/live-translate";

export const dynamic = "force-dynamic";

// Reacciones de la sala (las POWER_* y el rayo son las de antes; se siguen aceptando).
const REACTIONS = [
  "CLAP", "HEART", "LAUGH", "WOW", "LIKE", "QUESTION", "PARTY", "FIRE",
  "POWER_FLAME", "POWER_ROCKET", "POWER_BOOK", "EFECTO_RAYO_BUNKER",
];

/**
 * 💬 Chat y reacciones de la sala en vivo. Lo guarda el servidor (con el nombre real de quien
 * escribe) y traduce cada mensaje a los idiomas de la sala. Antes cualquiera, incluso sin sesión,
 * podía leer y escribir en el chat de cualquier sala con el nombre que quisiera.
 */
export async function POST(req: Request) {
  try {
    const supabase = serviceSupabase();
    const user = await userFromRequest(req, supabase);
    if (!user) return NextResponse.json({ error: "NO_AUTORIZADO" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const room = String(body?.room || "");
    const access = await roomAccess(supabase, user, room);
    if (!access.ok) return NextResponse.json({ error: access.reason }, { status: 403 });

    if (body?.kind === "reaction" && rateLimited(`react:${user.id}`, 20, 10_000)) {
      return NextResponse.json({ error: "DEMASIADO_RAPIDO" }, { status: 429 });
    }
    // Freno anti-spam: máximo 8 mensajes cada 10 segundos por persona.
    const since = new Date(Date.now() - 10_000).toISOString();
    const { count } = await supabase
      .from("bunker_messages")
      .select("id", { count: "exact", head: true })
      .eq("room_id", room)
      .eq("sender_id", user.id)
      .eq("kind", body?.kind === "reaction" ? "reaction" : "chat")
      .gte("created_at", since);
    if ((count || 0) >= 8) return NextResponse.json({ error: "DEMASIADO_RAPIDO" }, { status: 429 });

    // Momento dentro de la grabación (para repetir el chat sincronizado)
    let videoTimestamp: number | null = null;
    if (isUuid(body?.recordingId)) {
      const { data: rec } = await supabase
        .from("live_recordings")
        .select("started_at, status, community_id")
        .eq("id", body.recordingId)
        .maybeSingle();
      if (rec && rec.status === "recording" && rec.community_id === access.communityId) {
        videoTimestamp = Math.round(((Date.now() - Date.parse(rec.started_at)) / 1000) * 1000) / 1000;
      }
    }

    if (body?.kind === "reaction") {
      const code = String(body?.reaction || "");
      if (!REACTIONS.includes(code)) return NextResponse.json({ error: "REACCION_INVALIDA" }, { status: 400 });
      await supabase.from("bunker_messages").insert({
        room_id: room, content: code, sender_id: user.id, sender_name: access.name, kind: "reaction", video_timestamp: videoTimestamp,
      });
      return NextResponse.json({ ok: true });
    }

    const text = String(body?.text || "").trim().slice(0, 1000);
    if (!text) return NextResponse.json({ error: "VACIO" }, { status: 400 });
    const lang = cleanLang(body?.lang) || "es";

    const { data: row, error } = await supabase
      .from("bunker_messages")
      .insert({ room_id: room, content: text, sender_id: user.id, sender_name: access.name, lang, kind: "chat", video_timestamp: videoTimestamp })
      .select("id, created_at")
      .single();
    if (error || !row) return NextResponse.json({ error: "DB_ERROR" }, { status: 500 });

    const targets: string[] = Array.isArray(body?.targets) ? body.targets : [];
    const translations = await translateForRoom(text, lang, targets);
    if (Object.keys(translations).length) {
      await supabase.from("bunker_messages").update({ translations }).eq("id", row.id);
    }
    return NextResponse.json({ ok: true, id: row.id, createdAt: row.created_at, translations });
  } catch (error: any) {
    console.error("❌ Chat en vivo:", error?.message);
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
