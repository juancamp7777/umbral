import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRoomState, isUuid, rateLimited, roomAccess, serviceSupabase, setRoomState, userFromRequest, userFromToken } from "@/lib/live-server";

export const dynamic = "force-dynamic";

const BUCKET = "class-recordings";
// Una grabación abierta sin partes nuevas por más de este tiempo se da por terminada
// (por ejemplo, el profe cerró la pestaña sin detenerla).
const ORPHAN_MS = 20 * 60 * 1000;

type Rec = {
  id: string;
  community_id: string;
  event_id: string | null;
  status: string;
  started_at: string;
  segments: any;
  duration_sec: number | null;
  title: string | null;
};

const REC_COLUMNS = "id, community_id, event_id, status, started_at, segments, duration_sec, title";

function segmentsOf(rec: Pick<Rec, "segments">): any[] {
  return Array.isArray(rec.segments) ? rec.segments : [];
}

/** Cierra una grabación y, si tiene video, la publica como repetición. */
async function finalizeRecording(supabase: SupabaseClient, rec: Rec): Promise<"ready" | "failed"> {
  const status = segmentsOf(rec).length ? "ready" : "failed";
  const { data: closed } = await supabase
    .from("live_recordings")
    .update({ status, ended_at: new Date().toISOString() })
    .eq("id", rec.id)
    .eq("status", "recording") // si otra petición ya la cerró, no se publica dos veces
    .select("id");
  if (!closed?.length || status !== "ready") return status;

  const link = `umbral-recording:${rec.id}`;
  if (rec.event_id) {
    // La clase programada queda como su propia repetición (quien compró la entrada la puede ver).
    await supabase.from("community_events").update({ meeting_link: link }).eq("id", rec.event_id);
  } else {
    const fecha = new Date(rec.started_at).toISOString().slice(0, 10);
    await supabase.from("community_events").insert({
      id: crypto.randomUUID(),
      community_id: rec.community_id,
      title: `Clase grabada · ${fecha}`,
      description: rec.title || "Grabación de la sala en vivo",
      meeting_link: link,
      event_date: rec.started_at,
      energy_required: 0,
      status: "replay",
    });
  }
  return status;
}

/**
 * 🔴 Grabación de la clase (la hace el navegador del profe, por partes de ~4 minutos).
 * - start: abre la grabación (o retoma la que estaba abierta) y avisa a la sala.
 * - segment_url: enlace firmado para subir una parte al bucket PRIVADO.
 * - segment_done: anota la parte subida (con su momento dentro de la clase).
 * - stop: cierra la grabación y la publica como repetición (en el evento o en Eventos de la comunidad).
 * Solo el profe (dueño de la comunidad o admin).
 */
export async function POST(req: Request) {
  try {
    const supabase = serviceSupabase();
    const body = await req.json().catch(() => ({}));
    // Al cerrar la pestaña el navegador manda "stop" con sendBeacon, que no lleva cabeceras:
    // ahí (y solo para "stop") el token de la sesión viene en el cuerpo.
    const user =
      (await userFromRequest(req, supabase)) ||
      (body?.action === "stop" ? await userFromToken(supabase, body?.accessToken) : null);
    if (!user) return NextResponse.json({ error: "NO_AUTORIZADO" }, { status: 401 });

    const room = String(body?.room || "");
    const access = await roomAccess(supabase, user, room);
    if (!access.ok) return NextResponse.json({ error: access.reason }, { status: 403 });
    if (access.role !== "host") return NextResponse.json({ error: "SOLO_EL_PROFE" }, { status: 403 });
    if (rateLimited(`rec:${user.id}`, 60, 60_000)) return NextResponse.json({ error: "DEMASIADO_RAPIDO" }, { status: 429 });
    const action = String(body?.action || "");

    if (action === "start") {
      const state = await getRoomState(room);
      // ¿Hay una grabación abierta de esta sala? Se retoma (sigue numerando las partes).
      let openQuery = supabase
        .from("live_recordings")
        .select(REC_COLUMNS)
        .eq("community_id", access.communityId)
        .eq("status", "recording")
        .order("started_at", { ascending: false })
        .limit(5);
      openQuery = access.eventId ? openQuery.eq("event_id", access.eventId) : openQuery.is("event_id", null);
      const { data: open } = await openQuery;
      const now = Date.now();
      let resume: Rec | null = null;
      for (const r of (open || []) as Rec[]) {
        const segs = segmentsOf(r);
        const lastActivity = Math.max(Date.parse(r.started_at), ...segs.map((s: any) => Date.parse(s?.at || "") || 0));
        if (!resume && (r.id === state.recordingId || now - lastActivity < ORPHAN_MS)) resume = r;
        else await finalizeRecording(supabase, r); // grabación vieja que quedó abierta
      }
      if (resume) {
        const segs = segmentsOf(resume);
        const nextIndex = segs.length ? Math.max(...segs.map((s: any) => Number(s.index) || 0)) + 1 : 0;
        await setRoomState(room, { recordingId: resume.id, recordingStartedAt: resume.started_at });
        return NextResponse.json({ recordingId: resume.id, startedAt: resume.started_at, serverNow: new Date().toISOString(), nextIndex, resumed: true });
      }
      const { data: rec, error } = await supabase
        .from("live_recordings")
        .insert({ community_id: access.communityId, event_id: access.eventId, started_by: user.id, title: access.title, status: "recording" })
        .select("id, started_at")
        .single();
      if (error || !rec) return NextResponse.json({ error: "DB_ERROR" }, { status: 500 });
      await setRoomState(room, { recordingId: rec.id, recordingStartedAt: rec.started_at });
      // serverNow: el navegador mide el momento de cada parte con el reloj del servidor (el mismo de
      // los subtítulos guardados), así quedan sincronizados aunque el reloj del computador esté corrido.
      return NextResponse.json({ recordingId: rec.id, startedAt: rec.started_at, serverNow: new Date().toISOString(), nextIndex: 0, resumed: false });
    }

    // Las demás acciones son sobre una grabación de ESTA sala
    if (!isUuid(body?.recordingId)) return NextResponse.json({ error: "GRABACION_INVALIDA" }, { status: 400 });
    const { data: found } = await supabase.from("live_recordings").select(REC_COLUMNS).eq("id", body.recordingId).maybeSingle();
    const rec = found as Rec | null;
    if (!rec || rec.community_id !== access.communityId || (rec.event_id || null) !== access.eventId) {
      return NextResponse.json({ error: "GRABACION_INVALIDA" }, { status: 400 });
    }

    if (action === "segment_url") {
      if (rec.status !== "recording") return NextResponse.json({ error: "GRABACION_CERRADA" }, { status: 409 });
      const index = Math.max(0, Math.min(999, Math.floor(Number(body?.index || 0))));
      const ext = String(body?.mime || "").includes("mp4") ? "mp4" : "webm";
      const path = `${rec.community_id}/${rec.id}/${String(index).padStart(3, "0")}.${ext}`;
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path, { upsert: true });
      if (error || !data) return NextResponse.json({ error: "STORAGE_ERROR" }, { status: 500 });
      return NextResponse.json({ path, token: data.token, signedUrl: data.signedUrl });
    }

    if (action === "segment_done") {
      const index = Math.max(0, Math.min(999, Math.floor(Number(body?.index || 0))));
      const path = String(body?.path || "");
      if (!path.startsWith(`${rec.community_id}/${rec.id}/`) || path.includes("..")) {
        return NextResponse.json({ error: "RUTA_INVALIDA" }, { status: 400 });
      }
      const duration = Math.max(0, Math.min(3600, Number(body?.durationSec || 0)));
      const offset = Math.max(0, Math.min(86_400, Number(body?.offsetSec || 0)));
      const mime = String(body?.mime || "video/webm").slice(0, 60);
      const segments = segmentsOf(rec).filter((s: any) => s?.index !== index);
      segments.push({ index, path, duration, offset, size: Number(body?.size || 0), mime, at: new Date().toISOString() });
      segments.sort((a: any, b: any) => a.index - b.index);
      const total = segments.reduce((acc: number, s: any) => acc + Number(s.duration || 0), 0);
      await supabase.from("live_recordings").update({ segments, duration_sec: Math.round(total * 10) / 10 }).eq("id", rec.id);
      return NextResponse.json({ ok: true, segments: segments.length });
    }

    if (action === "stop") {
      if (rec.status !== "recording") return NextResponse.json({ ok: true, status: rec.status });
      const status = await finalizeRecording(supabase, rec);
      const state = await getRoomState(room);
      if (state.recordingId === rec.id) await setRoomState(room, { recordingId: null, recordingStartedAt: null }).catch(() => {});
      return NextResponse.json({ ok: true, status });
    }

    return NextResponse.json({ error: "ACCION_DESCONOCIDA" }, { status: 400 });
  } catch (error: any) {
    console.error("❌ Grabación en vivo:", error?.message);
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
