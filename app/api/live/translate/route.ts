import { NextResponse } from "next/server";
import { isUuid, rateLimited, roomAccess, serviceSupabase, userFromRequest } from "@/lib/live-server";
import { RECORDING_LANGS, cleanLang, translateForRoom } from "@/lib/live-translate";

export const dynamic = "force-dynamic";

/**
 * 🌍 Subtítulos en vivo: quien habla manda cada frase y recibe la traducción a todos los idiomas
 * de la sala en UNA sola llamada; luego la reparte a todos por la sala. Si la clase se está
 * grabando, la frase y sus traducciones quedan guardadas para la repetición.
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

    const text = String(body?.text || "").trim().slice(0, 600);
    if (!text) return NextResponse.json({ translations: {} });
    // Una persona hablando produce ~1 frase cada 2-4 s; 45 por minuto deja margen y frena abusos.
    if (rateLimited(`tr:${user.id}`, 45, 60_000)) return NextResponse.json({ translations: {}, error: "DEMASIADO_RAPIDO" }, { status: 429 });
    const from = cleanLang(body?.from) || "es";
    let targets: string[] = Array.isArray(body?.to) ? body.to.map(cleanLang).filter(Boolean) : [];

    // ¿Se está grabando esta sala? (la grabación tiene que ser de esta misma sala)
    let recording: { id: string; started_at: string } | null = null;
    if (isUuid(body?.recordingId)) {
      const { data } = await supabase
        .from("live_recordings")
        .select("id, started_at, community_id, event_id, status")
        .eq("id", body.recordingId)
        .maybeSingle();
      if (data && data.status === "recording" && data.community_id === access.communityId && (data.event_id || null) === access.eventId) {
        recording = { id: data.id, started_at: data.started_at };
        targets = Array.from(new Set([...targets, ...RECORDING_LANGS]));
      }
    }

    const translations = await translateForRoom(text, from, targets);

    if (recording) {
      // Momento de la frase dentro de la grabación (menos ~1,5 s que tarda en reconocerse la voz).
      const offset = Math.max(0, (Date.now() - Date.parse(recording.started_at)) / 1000 - 1.5);
      await supabase.from("live_captions").insert({
        recording_id: recording.id,
        community_id: access.communityId,
        speaker_id: user.id,
        speaker_name: access.name,
        t_offset: Math.round(offset * 100) / 100,
        lang: from,
        text,
        translations,
      });
    }

    return NextResponse.json({ translations });
  } catch (error: any) {
    console.error("❌ Subtítulos en vivo:", error?.message);
    return NextResponse.json({ translations: {}, error: "ERROR" }, { status: 500 });
  }
}
