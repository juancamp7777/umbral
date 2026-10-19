"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Track, type Room } from "livekit-client";
import fixWebmDuration from "fix-webm-duration";
import { supabase } from "@/lib/supabaseClient";
import { liveApi } from "./api";

/**
 * 🔴 Grabación de la clase en el navegador del profe.
 * - Video: lo que comparte en pantalla (o su cámara si no comparte).
 * - Audio: TODA la sala mezclada (su micrófono + el de cada participante).
 * - Por partes de ~4 minutos que se van subiendo mientras sigue la clase (si algo falla, solo se
 *   pierde una parte, no la clase entera). Cada parte lleva su momento exacto (reloj del servidor)
 *   para que los subtítulos traducidos queden sincronizados en la repetición.
 */

const BUCKET = "class-recordings";
const SEGMENT_MS = 4 * 60 * 1000;
const SEGMENT_MAX_BYTES = 38 * 1024 * 1024; // el bucket acepta hasta 50 MB por archivo
const VIDEO_MIMES = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4;codecs=avc1,mp4a", "video/mp4"];
const AUDIO_MIMES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

export type RecorderState = "idle" | "starting" | "recording" | "stopping";

function pickMime(hasVideo: boolean): string {
  if (typeof MediaRecorder === "undefined") return "";
  const list = hasVideo ? VIDEO_MIMES : AUDIO_MIMES;
  return list.find((m) => {
    try {
      return MediaRecorder.isTypeSupported(m);
    } catch {
      return false;
    }
  }) || "";
}

export function recorderSupported(): boolean {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && typeof AudioContext !== "undefined";
}

type Segment = {
  recorder: MediaRecorder;
  chunks: Blob[];
  bytes: number;
  startedAt: number;
  stoppedAt: number;
  offsetSec: number;
  index: number;
  mime: string;
  videoId: string | null;
  done: Promise<void>;
};

export function useRecorder(o: { room: Room; roomName: string; enabled: boolean; onProblem?: (code: string) => void }) {
  const { room, roomName, enabled } = o;
  const [state, setState] = useState<RecorderState>("idle");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState(0);
  const onProblemRef = useRef(o.onProblem);
  onProblemRef.current = o.onProblem;

  const s = useRef({
    active: false,
    recordingId: "" as string,
    serverStartMs: 0,
    skewMs: 0,
    nextIndex: 0,
    ctx: null as AudioContext | null,
    dest: null as MediaStreamAudioDestinationNode | null,
    nodes: new Map<string, MediaStreamAudioSourceNode>(),
    current: null as Segment | null,
    uploads: new Set<Promise<void>>(),
    tick: null as ReturnType<typeof setInterval> | null,
    candidate: { id: null as string | null, since: 0 },
    token: "",
  });

  const refreshToken = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    s.current.token = data.session?.access_token || "";
  }, []);

  // ---------- Audio de toda la sala ----------
  const syncAudio = useCallback(() => {
    const st = s.current;
    if (!st.ctx || !st.dest) return;
    const tracks: MediaStreamTrack[] = [];
    const lp = room.localParticipant;
    for (const src of [Track.Source.Microphone, Track.Source.ScreenShareAudio]) {
      const t = lp.getTrackPublication(src)?.track?.mediaStreamTrack;
      if (t && t.readyState === "live") tracks.push(t);
    }
    room.remoteParticipants.forEach((p) => {
      p.audioTrackPublications.forEach((pub) => {
        const t = pub.track?.mediaStreamTrack;
        if (t && t.readyState === "live") tracks.push(t);
      });
    });
    const ids = new Set(tracks.map((t) => t.id));
    for (const [id, node] of st.nodes) {
      if (!ids.has(id)) {
        try {
          node.disconnect();
        } catch {
          /* nada */
        }
        st.nodes.delete(id);
      }
    }
    for (const t of tracks) {
      if (st.nodes.has(t.id)) continue;
      try {
        const node = st.ctx.createMediaStreamSource(new MediaStream([t]));
        node.connect(st.dest);
        st.nodes.set(t.id, node);
      } catch {
        /* pista sin audio todavía */
      }
    }
  }, [room]);

  const pickVideo = useCallback((): MediaStreamTrack | null => {
    const lp = room.localParticipant;
    for (const src of [Track.Source.ScreenShare, Track.Source.Camera]) {
      const tr = lp.getTrackPublication(src)?.track;
      const mst = tr?.mediaStreamTrack;
      if (tr && !tr.isMuted && mst && mst.readyState === "live") return mst;
    }
    return null;
  }, [room]);

  // ---------- Subir una parte (con reintentos) ----------
  const upload = useCallback(async (seg: Segment, blob: Blob) => {
    const st = s.current;
    const durationSec = Math.max(0.5, (seg.stoppedAt - seg.startedAt) / 1000);
    for (let attempt = 0; attempt < 4; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt));
      const urlRes = await liveApi<{ path: string; token: string }>("recording", {
        room: roomName, action: "segment_url", recordingId: st.recordingId, index: seg.index, mime: seg.mime,
      });
      if (!urlRes.ok || !urlRes.data?.path) {
        if (urlRes.status === 409) break; // la grabación ya se cerró
        continue;
      }
      const contentType = seg.mime.split(";")[0] || "video/webm";
      const { error } = await supabase.storage.from(BUCKET).uploadToSignedUrl(urlRes.data.path, urlRes.data.token, blob, { contentType, upsert: true });
      if (error) continue;
      const done = await liveApi("recording", {
        room: roomName, action: "segment_done", recordingId: st.recordingId, index: seg.index, path: urlRes.data.path,
        durationSec, offsetSec: seg.offsetSec, size: blob.size, mime: contentType,
      });
      if (done.ok) return true;
    }
    setFailed((f) => f + 1);
    onProblemRef.current?.("UPLOAD_FAILED");
    return false;
  }, [roomName]);

  const finishSegment = useCallback(async (seg: Segment) => {
    const st = s.current;
    if (!seg.chunks.length) return;
    let blob = new Blob(seg.chunks, { type: seg.mime.split(";")[0] || "video/webm" });
    seg.chunks = [];
    if (blob.type.includes("webm")) {
      try {
        // Sin esto, los .webm del navegador no tienen duración y no se pueden adelantar.
        blob = await fixWebmDuration(blob, seg.stoppedAt - seg.startedAt, { logger: false });
      } catch {
        /* se sube igual */
      }
    }
    const p = upload(seg, blob).then(() => undefined);
    st.uploads.add(p);
    setPending(st.uploads.size);
    p.finally(() => {
      st.uploads.delete(p);
      setPending(st.uploads.size);
    });
  }, [upload]);

  const startSegment = useCallback(() => {
    const st = s.current;
    if (!st.dest) return;
    syncAudio();
    const video = pickVideo();
    const mime = pickMime(!!video);
    const stream = new MediaStream([...(video ? [video] : []), ...st.dest.stream.getAudioTracks()]);
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        mimeType: mime || undefined,
        videoBitsPerSecond: 1_000_000,
        audioBitsPerSecond: 96_000,
      });
    } catch {
      onProblemRef.current?.("RECORDER_FAILED");
      return;
    }
    const now = Date.now();
    let resolveDone: () => void = () => {};
    const seg: Segment = {
      recorder,
      chunks: [],
      bytes: 0,
      startedAt: now,
      stoppedAt: now,
      offsetSec: Math.max(0, (now + st.skewMs - st.serverStartMs) / 1000),
      index: st.nextIndex++,
      mime: recorder.mimeType || mime || (video ? "video/webm" : "audio/webm"),
      videoId: video?.id || null,
      done: new Promise<void>((r) => (resolveDone = r)),
    };
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size) {
        seg.chunks.push(e.data);
        seg.bytes += e.data.size;
      }
    };
    recorder.onstop = () => {
      seg.stoppedAt = seg.stoppedAt > seg.startedAt ? seg.stoppedAt : Date.now();
      finishSegment(seg).finally(resolveDone);
    };
    recorder.onerror = () => onProblemRef.current?.("RECORDER_ERROR");
    try {
      recorder.start(1000);
    } catch {
      onProblemRef.current?.("RECORDER_FAILED");
      return;
    }
    st.current = seg;
    st.candidate = { id: seg.videoId, since: now };
  }, [finishSegment, pickVideo, syncAudio]);

  const closeSegment = useCallback((): Promise<void> => {
    const st = s.current;
    const seg = st.current;
    st.current = null;
    if (!seg) return Promise.resolve();
    seg.stoppedAt = Date.now();
    try {
      if (seg.recorder.state !== "inactive") seg.recorder.stop();
      else finishSegment(seg);
    } catch {
      /* nada */
    }
    return seg.done;
  }, [finishSegment]);

  const teardown = useCallback(() => {
    const st = s.current;
    if (st.tick) clearInterval(st.tick);
    st.tick = null;
    for (const node of st.nodes.values()) {
      try {
        node.disconnect();
      } catch {
        /* nada */
      }
    }
    st.nodes.clear();
    st.ctx?.close().catch(() => {});
    st.ctx = null;
    st.dest = null;
  }, []);

  const start = useCallback(async () => {
    const st = s.current;
    if (!enabled || st.active || !recorderSupported()) return false;
    setState("starting");
    const res = await liveApi<{ recordingId: string; startedAt: string; serverNow: string; nextIndex: number }>("recording", { room: roomName, action: "start" });
    if (!res.ok || !res.data?.recordingId) {
      setState("idle");
      onProblemRef.current?.(res.data?.error || "START_FAILED");
      return false;
    }
    await refreshToken();
    st.recordingId = res.data.recordingId;
    st.serverStartMs = Date.parse(res.data.startedAt);
    st.skewMs = Date.parse(res.data.serverNow || new Date().toISOString()) - Date.now();
    st.nextIndex = Number(res.data.nextIndex || 0);
    try {
      st.ctx = new AudioContext();
      await st.ctx.resume().catch(() => {});
      st.dest = st.ctx.createMediaStreamDestination();
    } catch {
      setState("idle");
      onProblemRef.current?.("AUDIO_FAILED");
      return false;
    }
    st.active = true;
    startSegment();
    setStartedAt(Date.now());
    setState("recording");

    st.tick = setInterval(() => {
      if (!st.active) return;
      syncAudio();
      const seg = st.current;
      if (!seg) return startSegment();
      const now = Date.now();
      // ¿Cambió lo que se ve (empezó/terminó de compartir pantalla, prendió/apagó la cámara)?
      const vid = pickVideo()?.id || null;
      if (vid !== st.candidate.id) st.candidate = { id: vid, since: now };
      const sourceChanged = vid !== seg.videoId && now - st.candidate.since > 1500;
      if (sourceChanged || now - seg.startedAt >= SEGMENT_MS || seg.bytes >= SEGMENT_MAX_BYTES) {
        closeSegment();
        startSegment();
      }
    }, 1000);
    return true;
  }, [closeSegment, enabled, pickVideo, refreshToken, roomName, startSegment, syncAudio]);

  const stop = useCallback(async () => {
    const st = s.current;
    if (!st.active) return;
    st.active = false;
    setState("stopping");
    if (st.tick) clearInterval(st.tick);
    st.tick = null;
    await closeSegment();
    await Promise.allSettled(Array.from(st.uploads));
    teardown();
    await liveApi("recording", { room: roomName, action: "stop", recordingId: st.recordingId });
    setState("idle");
    setStartedAt(null);
  }, [closeSegment, roomName, teardown]);

  // Renovar el token de la sesión (para el aviso de cierre de pestaña)
  useEffect(() => {
    if (state !== "recording") return;
    const t = setInterval(refreshToken, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, [state, refreshToken]);

  // Si se cierra la pestaña grabando: avisar y, si igual se va, publicar lo que alcanzó a subir.
  useEffect(() => {
    if (state !== "recording" && state !== "stopping") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onPageHide = () => {
      const st = s.current;
      if (!st.recordingId || !st.token) return;
      try {
        navigator.sendBeacon(
          "/api/live/recording",
          new Blob([JSON.stringify({ room: roomName, action: "stop", recordingId: st.recordingId, accessToken: st.token })], { type: "application/json" }),
        );
      } catch {
        /* nada */
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [state, roomName]);

  // Salir de la sala grabando = detener y publicar
  const stopRef = useRef(stop);
  stopRef.current = stop;
  useEffect(() => () => {
    if (s.current.active) stopRef.current();
  }, []);

  return { state, startedAt, pending, failed, start, stop, supported: recorderSupported() };
}
