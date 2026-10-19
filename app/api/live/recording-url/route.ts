import { NextResponse } from "next/server";
import { isUuid, rateLimited, roomAccess, serviceSupabase, userFromRequest } from "@/lib/live-server";

export const dynamic = "force-dynamic";

/**
 * ▶️ Repetición de una clase: enlaces firmados (1 hora) a las partes del video, los subtítulos
 * guardados con sus traducciones y el chat/reacciones de ese rato (para verlos sincronizados).
 * Solo para quien tiene acceso a esa sala (comunidad o evento).
 * Todos los tiempos van en segundos desde el inicio de la grabación, medidos con el reloj del servidor.
 */
export async function POST(req: Request) {
  try {
    const supabase = serviceSupabase();
    const user = await userFromRequest(req, supabase);
    if (!user) return NextResponse.json({ error: "NO_AUTORIZADO" }, { status: 401 });
    if (rateLimited(`replay:${user.id}`, 30, 60_000)) return NextResponse.json({ error: "DEMASIADO_RAPIDO" }, { status: 429 });

    const { recordingId } = await req.json().catch(() => ({}));
    if (!isUuid(recordingId)) return NextResponse.json({ error: "GRABACION_INVALIDA" }, { status: 400 });
    const { data: rec } = await supabase
      .from("live_recordings")
      .select("id, community_id, event_id, title, status, started_at, ended_at, duration_sec, segments")
      .eq("id", recordingId)
      .maybeSingle();
    if (!rec || rec.status !== "ready") return NextResponse.json({ error: "GRABACION_NO_DISPONIBLE" }, { status: 404 });

    const room = rec.event_id || rec.community_id;
    const access = await roomAccess(supabase, user, room);
    if (!access.ok) return NextResponse.json({ error: access.reason }, { status: 403 });

    const segments = (Array.isArray(rec.segments) ? rec.segments : []).sort((a: any, b: any) => a.index - b.index);
    const { data: signed } = await supabase.storage
      .from("class-recordings")
      .createSignedUrls(segments.map((s: any) => s.path), 3600);
    const urls = new Map((signed || []).map((s: any) => [s.path, s.signedUrl]));

    const startedMs = Date.parse(rec.started_at);
    const endedAt = rec.ended_at || new Date(startedMs + Number(rec.duration_sec || 0) * 1000 + 60_000).toISOString();

    const [{ data: captions }, { data: chat }] = await Promise.all([
      supabase
        .from("live_captions")
        .select("t_offset, speaker_name, lang, text, translations")
        .eq("recording_id", rec.id)
        .order("t_offset", { ascending: true })
        .limit(5000),
      supabase
        .from("bunker_messages")
        .select("created_at, sender_name, content, lang, translations, kind")
        .eq("room_id", room)
        .gte("created_at", rec.started_at)
        .lte("created_at", endedAt)
        .in("kind", ["chat", "reaction"])
        .order("created_at", { ascending: true })
        .limit(2000),
    ]);

    // Momento de cada parte: si la parte no lo trae (grabaciones viejas), va pegada a la anterior.
    let cursor = 0;
    const parts = segments.map((s: any) => {
      const offset = Number.isFinite(Number(s.offset)) && s.offset !== undefined ? Number(s.offset) : cursor;
      const duration = Number(s.duration || 0);
      cursor = offset + duration;
      return { url: urls.get(s.path) || null, duration, offset, mime: s.mime || "video/webm" };
    });

    return NextResponse.json({
      title: rec.title,
      startedAt: rec.started_at,
      duration: Number(rec.duration_sec || 0),
      segments: parts.filter((s: any) => s.url),
      captions: (captions || []).map((c: any) => ({
        t: Number(c.t_offset),
        speaker: c.speaker_name,
        lang: c.lang,
        text: c.text,
        translations: c.translations || {},
      })),
      chat: (chat || []).map((m: any) => ({
        t: Math.max(0, (Date.parse(m.created_at) - startedMs) / 1000),
        name: m.sender_name,
        text: m.content,
        lang: m.lang,
        translations: m.translations || {},
        kind: m.kind,
      })),
    });
  } catch (error: any) {
    console.error("❌ Repetición:", error?.message);
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
