"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Captions,
  CaptionsOff,
  Loader2,
  Maximize,
  Minimize,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ScrollText,
  Search,
  Volume2,
  VolumeX,
  X,
  Languages,
  AudioLines,
} from "lucide-react";
import { tL } from "@/lib/languages";
import { liveApi } from "./live/api";
import { LIVE_LANGS, liveLang } from "./live/langs";
import { pickVoice, ttsSupported } from "./live/useInterpreter";
import { emojiFor } from "./live/Reactions";
import { formatClock } from "./live/ui";

/**
 * ▶️ Repeticiones de clases: se abre en grande (modo cine), con subtítulos en el idioma de cada
 * persona, voz traducida opcional, transcripción con buscador (clic = saltar a ese momento),
 * el chat y las reacciones de la clase sincronizados, velocidad y atajos de teclado.
 * También reproduce los videos subidos con el formato viejo (sin subtítulos).
 */

type Segment = { url: string; duration: number; offset: number; mime: string };
type Caption = { t: number; speaker: string; lang: string; text: string; translations: Record<string, string> };
type ChatMsg = { t: number; name: string; text: string; lang: string; translations: Record<string, string>; kind: "chat" | "reaction" };
type Replay = { title: string; duration: number; segments: Segment[]; captions: Caption[]; chat: ChatMsg[] };

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function lastIndexAtOrBefore<T extends { t: number }>(list: T[], t: number): number {
  let lo = 0;
  let hi = list.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].t <= t) {
      ans = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return ans;
}

function textIn(item: { lang: string; text: string; translations: Record<string, string> }, l: string) {
  if (item.lang === l) return { main: item.text, original: null as string | null };
  const t = item.translations?.[l];
  return t ? { main: t, original: item.text } : { main: item.text, original: null };
}

// ------------------------------------------------------------------------------------------
function Theater({ recordingId, videoUrl, lang, title, onClose }: { recordingId?: string; videoUrl?: string; lang: string; title?: string; onClose: () => void }) {
  const [data, setData] = useState<Replay | null>(null);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [now, setNow] = useState(0);
  const [legacyDuration, setLegacyDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [ccOn, setCcOn] = useState(true);
  const [ccLang, setCcLang] = useState(lang);
  const [voiceOn, setVoiceOn] = useState(false);
  const [panel, setPanel] = useState<"text" | "chat" | null>(null);
  const [query, setQuery] = useState("");
  const [showControls, setShowControls] = useState(true);
  const [isFs, setIsFs] = useState(false);
  const [floating, setFloating] = useState<Array<{ id: number; emoji: string; x: number }>>([]);
  const [menu, setMenu] = useState<null | "lang" | "speed">(null);
  const [, repaint] = useState(0); // para mostrar el reproductor correcto al pasar de una parte a otra

  const boxRef = useRef<HTMLDivElement>(null);
  const vids = [useRef<HTMLVideoElement>(null), useRef<HTMLVideoElement>(null)];
  const active = useRef(0); // qué <video> se está viendo
  const seg = useRef(0); // qué parte se está viendo
  const lastT = useRef(0);
  const spoken = useRef(-1);
  const refreshed = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const floatSeq = useRef(0);

  // ---------- Datos ----------
  const fetchData = useCallback(async () => {
    if (!recordingId) {
      setData({ title: title || "", duration: 0, segments: videoUrl ? [{ url: videoUrl, duration: 0, offset: 0, mime: "video/mp4" }] : [], captions: [], chat: [] });
      return;
    }
    const r = await liveApi<Replay>("recording-url", { recordingId });
    if (!r.ok || !r.data?.segments) {
      setError(
        r.data?.error === "NO_AUTORIZADO"
          ? tL(lang, "Inicia sesión para ver la repetición.", "Log in to watch the replay.")
          : r.data?.error === "NO_ACCESS"
            ? tL(lang, "Esta repetición es para miembros o para quienes compraron la entrada.", "This replay is for members or ticket holders.")
            : tL(lang, "No pudimos cargar la repetición. Inténtalo de nuevo.", "We couldn't load the replay. Try again."),
      );
      return;
    }
    const d = r.data;
    d.segments = [...d.segments].sort((a, b) => a.offset - b.offset);
    d.captions = [...(d.captions || [])].sort((a, b) => a.t - b.t);
    d.chat = [...(d.chat || [])].sort((a, b) => a.t - b.t);
    setData(d);
  }, [recordingId, videoUrl, title, lang]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const segs = data?.segments || [];
  const total = useMemo(() => {
    if (!segs.length) return 0;
    if (!recordingId) return legacyDuration;
    const last = segs[segs.length - 1];
    return Math.max(data?.duration || 0, last.offset + last.duration);
  }, [segs, recordingId, legacyDuration, data?.duration]);

  // Idiomas disponibles para subtítulos
  const ccLangs = useMemo(() => {
    const set = new Set<string>();
    (data?.captions || []).forEach((c) => {
      set.add(c.lang);
      Object.keys(c.translations || {}).forEach((k) => set.add(k));
    });
    return LIVE_LANGS.filter((l) => set.has(l.code));
  }, [data?.captions]);

  useEffect(() => {
    if (!ccLangs.length) return;
    if (!ccLangs.some((l) => l.code === ccLang)) setCcLang(ccLangs.some((l) => l.code === lang) ? lang : ccLangs[0].code);
  }, [ccLangs, ccLang, lang]);

  // ---------- Reproducción por partes (sin cortes: la siguiente se precarga) ----------
  const el = (i: number) => vids[i].current;
  const segAt = useCallback(
    (t: number) => {
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const end = s.offset + (s.duration || Infinity);
        if (t < end) return { i, local: Math.max(0, t - s.offset) };
      }
      const i = Math.max(0, segs.length - 1);
      return { i, local: segs[i]?.duration || 0 };
    },
    [segs],
  );

  const loadInto = useCallback(
    (which: number, i: number) => {
      const v = el(which);
      const s = segs[i];
      if (!v || !s) return;
      if (v.dataset.seg !== String(i)) {
        v.dataset.seg = String(i);
        v.src = s.url;
        v.preload = "auto";
        v.load();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [segs],
  );

  const applyAudio = useCallback(() => {
    const vol = muted ? 0 : volume * (voiceOn ? 0.3 : 1);
    vids.forEach((r) => {
      if (r.current) {
        r.current.volume = Math.max(0, Math.min(1, vol));
        r.current.muted = muted;
        r.current.playbackRate = rate;
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muted, volume, voiceOn, rate]);
  useEffect(applyAudio, [applyAudio]);

  const seek = useCallback(
    (t: number, play?: boolean) => {
      if (!segs.length) return;
      const target = Math.max(0, Math.min(total || Infinity, t));
      const { i, local } = segAt(target);
      const v = el(active.current);
      if (!v) return;
      const wasPlaying = play ?? !v.paused;
      if (seg.current !== i || v.dataset.seg !== String(i)) {
        seg.current = i;
        loadInto(active.current, i);
      }
      const go = () => {
        try {
          v.currentTime = local;
        } catch {
          /* aún no */
        }
        applyAudio();
        if (wasPlaying) v.play().catch(() => {});
      };
      if (v.readyState >= 1) go();
      else v.addEventListener("loadedmetadata", go, { once: true });
      if (i + 1 < segs.length) loadInto(1 - active.current, i + 1);
      lastT.current = target;
      spoken.current = -1;
      if (ttsSupported()) window.speechSynthesis.cancel();
      setNow(target);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [segs, total, segAt, loadInto, applyAudio],
  );

  // Primera carga
  useEffect(() => {
    if (!segs.length) return;
    active.current = 0;
    seg.current = 0;
    loadInto(0, 0);
    if (segs.length > 1) loadInto(1, 1);
    const v = el(0);
    if (v) v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segs.length]);

  const togglePlay = useCallback(() => {
    const v = el(active.current);
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else {
      v.pause();
      if (ttsSupported()) window.speechSynthesis.cancel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onEnded = (which: number) => {
    if (which !== active.current) return;
    const next = seg.current + 1;
    if (next >= segs.length) {
      setPlaying(false);
      return;
    }
    const other = 1 - which;
    if (el(other)?.dataset.seg !== String(next)) loadInto(other, next);
    const o = el(other);
    if (!o) return;
    active.current = other;
    seg.current = next;
    o.currentTime = 0;
    applyAudio();
    o.play().catch(() => {});
    repaint((x) => x + 1);
    if (next + 1 < segs.length) setTimeout(() => loadInto(which, next + 1), 300);
  };

  const onTime = (which: number) => {
    if (which !== active.current) return;
    const v = el(which);
    const s = segs[seg.current];
    if (!v || !s) return;
    const t = s.offset + v.currentTime;
    // Reacciones de la clase que pasan en este momento
    const prev = lastT.current;
    if (data?.chat?.length && t > prev && t - prev < 2) {
      const fresh = data.chat.filter((m) => m.kind === "reaction" && m.t > prev && m.t <= t);
      if (fresh.length) {
        const items = fresh.slice(0, 6).map((m) => ({ id: ++floatSeq.current, emoji: emojiFor(m.text) || "✨", x: 60 + Math.random() * 32 }));
        setFloating((f) => [...f.slice(-20), ...items]);
        const ids = new Set(items.map((x) => x.id));
        setTimeout(() => setFloating((f) => f.filter((x) => !ids.has(x.id))), 2600);
      }
    }
    lastT.current = t;
    setNow(t);
  };

  const onMediaError = async () => {
    // Los enlaces firmados vencen en 1 hora: se piden de nuevo una vez y se sigue donde iba.
    if (!recordingId || refreshed.current) {
      setError(tL(lang, "No se pudo reproducir esta parte del video.", "This part of the video couldn't be played."));
      return;
    }
    refreshed.current = true;
    const at = now;
    await fetchData();
    vids.forEach((r) => r.current && delete r.current.dataset.seg);
    setTimeout(() => seek(at, true), 200);
  };

  // ---------- Subtítulos y voz ----------
  const captions = data?.captions || [];
  const ci = lastIndexAtOrBefore(captions, now);
  const current = ci >= 0 && now - captions[ci].t < 7 && (ci + 1 >= captions.length || captions[ci + 1].t > now) ? captions[ci] : null;
  const shown = current ? textIn(current, ccLang) : null;

  useEffect(() => {
    if (!voiceOn || !playing || !current || ci === spoken.current || !ttsSupported()) return;
    spoken.current = ci;
    if (current.lang === ccLang) return;
    const t = current.translations?.[ccLang];
    if (!t) return;
    const u = new SpeechSynthesisUtterance(t);
    const voice = pickVoice(ccLang);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || liveLang(ccLang).speech;
    u.rate = Math.min(1.6, 1.05 * rate);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }, [ci, current, voiceOn, playing, ccLang, rate]);

  useEffect(() => () => {
    if (ttsSupported()) window.speechSynthesis.cancel();
  }, []);

  // ---------- Pantalla completa, controles, teclado ----------
  useEffect(() => {
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);
  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else boxRef.current?.requestFullscreen?.().catch(() => {});
  };
  const poke = () => {
    setShowControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setShowControls(false), 2800);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t?.closest("input,textarea,select")) return;
      const k = e.key.toLowerCase();
      if (k === "escape" && !document.fullscreenElement) onClose();
      else if (k === " " || k === "k") togglePlay();
      else if (k === "arrowleft" || k === "j") seek(now - 10);
      else if (k === "arrowright" || k === "l") seek(now + 10);
      else if (k === "m") setMuted((m) => !m);
      else if (k === "c") setCcOn((c) => !c);
      else if (k === "f") toggleFs();
      else return;
      e.preventDefault();
      poke();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const chatUntilNow = (data?.chat || []).filter((m) => m.kind === "chat" && m.t <= now).slice(-120);
  const filteredCaps = query.trim()
    ? captions.filter((c) => {
        const q = query.toLowerCase();
        return textIn(c, ccLang).main.toLowerCase().includes(q) || c.text.toLowerCase().includes(q) || (c.speaker || "").toLowerCase().includes(q);
      })
    : captions;
  const hasCaptions = captions.length > 0;
  const hasChat = (data?.chat || []).some((m) => m.kind === "chat");

  return (
    <div className="fixed inset-0 z-[10001] flex flex-col bg-[#050507] text-white md:flex-row" role="dialog" aria-modal="true" aria-label={title || data?.title || tL(lang, "Repetición", "Replay")}>
      <div ref={boxRef} className="relative flex min-h-0 flex-1 flex-col bg-black" onMouseMove={poke} onTouchStart={poke}>
        {/* Título y cerrar */}
        <div className={`absolute inset-x-0 top-0 z-30 flex items-center gap-3 bg-gradient-to-b from-black/80 to-transparent px-4 pb-8 pt-3 transition-opacity ${showControls || !playing ? "opacity-100" : "opacity-0"}`}>
          <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{title || data?.title || tL(lang, "Repetición", "Replay")}</p>
          <button type="button" onClick={onClose} className="rounded-full bg-white/10 p-2 hover:bg-white/20" aria-label={tL(lang, "Cerrar", "Close")}>
            <X size={18} />
          </button>
        </div>

        {/* Video (dos reproductores para pasar de una parte a la otra sin cortes) */}
        <div className="relative min-h-0 flex-1" onClick={togglePlay}>
          {[0, 1].map((i) => (
            <video
              key={i}
              ref={vids[i]}
              playsInline
              className={`absolute inset-0 h-full w-full object-contain ${i === active.current ? "opacity-100" : "pointer-events-none opacity-0"}`}
              onPlay={() => i === active.current && setPlaying(true)}
              onPause={() => i === active.current && setPlaying(false)}
              onWaiting={() => i === active.current && setBuffering(true)}
              onPlaying={() => i === active.current && setBuffering(false)}
              onEnded={() => onEnded(i)}
              onTimeUpdate={() => onTime(i)}
              onLoadedMetadata={(e) => {
                if (!recordingId && i === 0 && Number.isFinite(e.currentTarget.duration)) setLegacyDuration(e.currentTarget.duration);
              }}
              onError={() => i === active.current && onMediaError()}
            />
          ))}
          {(!data && !error) || buffering ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 size={34} className="animate-spin text-white/60" />
            </div>
          ) : null}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center p-8 text-center text-[15px] text-white/70">{error}</div>
          )}
          {data && !playing && !buffering && !error && (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="rounded-full bg-white/15 p-6 backdrop-blur">
                <Play size={36} className="ml-1 fill-white" />
              </span>
            </div>
          )}
          {/* Reacciones de la clase */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {floating.map((f) => (
              <span key={f.id} className="absolute bottom-16 text-[38px]" style={{ left: `${f.x}%`, animation: "lkrise 2.6s ease-out forwards" }}>
                {f.emoji}
              </span>
            ))}
          </div>
          {/* Subtítulos */}
          {ccOn && shown && (
            <div className="pointer-events-none absolute inset-x-0 bottom-20 flex justify-center px-4 md:bottom-24">
              <div className="max-w-3xl rounded-2xl bg-black/75 px-4 py-2.5 text-center ring-1 ring-white/10 backdrop-blur">
                {current?.speaker && <p className="text-[11px] font-semibold text-white/50">{current.speaker}</p>}
                <p className="text-[17px] font-semibold leading-snug md:text-[21px]">{shown.main}</p>
              </div>
            </div>
          )}
        </div>

        {/* Controles */}
        <div className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pb-3 pt-10 transition-opacity md:px-5 ${showControls || !playing ? "opacity-100" : "opacity-0"}`}>
          <div className="group/seek relative mb-2 h-4 cursor-pointer" onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            seek(((e.clientX - r.left) / r.width) * total);
          }}>
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/20 group-hover/seek:h-1.5">
              <div className="h-full rounded-full bg-blue-500" style={{ width: `${total ? Math.min(100, (now / total) * 100) : 0}%` }} />
            </div>
            {hasCaptions &&
              captions.length < 400 &&
              captions.map((c, i) => (
                <span key={i} className="absolute top-1/2 h-1 w-px -translate-y-1/2 bg-white/25" style={{ left: `${total ? (c.t / total) * 100 : 0}%` }} aria-hidden />
              ))}
          </div>
          <div className="flex items-center gap-1.5 md:gap-2">
            <button type="button" onClick={togglePlay} className="rounded-xl p-2 hover:bg-white/10" aria-label={playing ? tL(lang, "Pausar", "Pause") : tL(lang, "Reproducir", "Play")}>
              {playing ? <Pause size={20} className="fill-white" /> : <Play size={20} className="fill-white" />}
            </button>
            <button type="button" onClick={() => seek(now - 10)} className="rounded-xl p-2 hover:bg-white/10" aria-label={tL(lang, "Atrás 10 segundos", "Back 10 seconds")}>
              <RotateCcw size={18} />
            </button>
            <button type="button" onClick={() => seek(now + 10)} className="rounded-xl p-2 hover:bg-white/10" aria-label={tL(lang, "Adelante 10 segundos", "Forward 10 seconds")}>
              <RotateCw size={18} />
            </button>
            <button type="button" onClick={() => setMuted((m) => !m)} className="rounded-xl p-2 hover:bg-white/10" aria-label={muted ? tL(lang, "Activar sonido", "Unmute") : tL(lang, "Silenciar", "Mute")}>
              {muted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                setMuted(v === 0);
              }}
              className="hidden w-20 accent-white md:block"
              aria-label={tL(lang, "Volumen", "Volume")}
            />
            <span className="ml-1 text-[12px] tabular-nums text-white/70">
              {formatClock(now)} / {formatClock(total)}
            </span>
            <div className="ml-auto flex items-center gap-1">
              {hasCaptions && (
                <>
                  <button type="button" onClick={() => setCcOn((c) => !c)} className={`rounded-xl p-2 ${ccOn ? "bg-white/15" : "hover:bg-white/10"}`} aria-label={tL(lang, "Subtítulos", "Captions")} title={tL(lang, "Subtítulos", "Captions")}>
                    {ccOn ? <Captions size={18} /> : <CaptionsOff size={18} />}
                  </button>
                  <div className="relative">
                    <button type="button" onClick={() => setMenu(menu === "lang" ? null : "lang")} className="flex items-center gap-1 rounded-xl px-2 py-2 text-[12px] font-semibold hover:bg-white/10" aria-label={tL(lang, "Idioma de subtítulos", "Caption language")}>
                      <Languages size={16} /> {ccLang.toUpperCase()}
                    </button>
                    {menu === "lang" && (
                      <div className="absolute bottom-full right-0 mb-2 w-48 rounded-2xl bg-[#111]/95 p-1.5 shadow-2xl ring-1 ring-white/10">
                        {ccLangs.map((l) => (
                          <button
                            key={l.code}
                            type="button"
                            onClick={() => {
                              setCcLang(l.code);
                              setMenu(null);
                              spoken.current = -1;
                            }}
                            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] ${ccLang === l.code ? "bg-blue-500/20" : "hover:bg-white/[0.06]"}`}
                          >
                            {l.flag} {l.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {ttsSupported() && (
                    <button type="button" onClick={() => setVoiceOn((v) => !v)} className={`rounded-xl p-2 ${voiceOn ? "bg-blue-500 text-white" : "hover:bg-white/10"}`} aria-label={tL(lang, "Voz traducida", "Translated voice")} title={tL(lang, "Voz traducida", "Translated voice")}>
                      <AudioLines size={18} />
                    </button>
                  )}
                </>
              )}
              <div className="relative">
                <button type="button" onClick={() => setMenu(menu === "speed" ? null : "speed")} className="rounded-xl px-2 py-2 text-[12px] font-semibold tabular-nums hover:bg-white/10" aria-label={tL(lang, "Velocidad", "Speed")}>
                  {rate}x
                </button>
                {menu === "speed" && (
                  <div className="absolute bottom-full right-0 mb-2 rounded-2xl bg-[#111]/95 p-1.5 shadow-2xl ring-1 ring-white/10">
                    {SPEEDS.map((s) => (
                      <button key={s} type="button" onClick={() => (setRate(s), setMenu(null))} className={`block w-full rounded-xl px-4 py-1.5 text-[13px] tabular-nums ${rate === s ? "bg-blue-500/20" : "hover:bg-white/[0.06]"}`}>
                        {s}x
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {hasCaptions && (
                <button type="button" onClick={() => setPanel(panel === "text" ? null : "text")} className={`rounded-xl p-2 ${panel === "text" ? "bg-white/15" : "hover:bg-white/10"}`} aria-label={tL(lang, "Transcripción", "Transcript")} title={tL(lang, "Transcripción", "Transcript")}>
                  <ScrollText size={18} />
                </button>
              )}
              {hasChat && (
                <button type="button" onClick={() => setPanel(panel === "chat" ? null : "chat")} className={`rounded-xl p-2 ${panel === "chat" ? "bg-white/15" : "hover:bg-white/10"}`} aria-label={tL(lang, "Chat de la clase", "Class chat")} title={tL(lang, "Chat de la clase", "Class chat")}>
                  <MessageSquare size={18} />
                </button>
              )}
              <button type="button" onClick={toggleFs} className="rounded-xl p-2 hover:bg-white/10" aria-label={tL(lang, "Pantalla completa", "Full screen")}>
                {isFs ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Transcripción / chat de la clase */}
      {panel && (
        <aside className="flex max-h-[45vh] min-h-0 flex-col border-t border-white/10 bg-[#0b0b0f] md:max-h-none md:w-[360px] md:border-l md:border-t-0">
          <div className="flex items-center gap-2 border-b border-white/[0.06] p-3">
            <p className="flex-1 text-[14px] font-semibold">{panel === "text" ? tL(lang, "Transcripción", "Transcript") : tL(lang, "Chat de la clase", "Class chat")}</p>
            <button type="button" onClick={() => setPanel(null)} className="rounded-lg p-1.5 text-white/50 hover:bg-white/[0.06] hover:text-white" aria-label={tL(lang, "Cerrar panel", "Close panel")}>
              <X size={16} />
            </button>
          </div>
          {panel === "text" ? (
            <>
              <div className="p-3">
                <div className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-3 ring-1 ring-white/[0.08]">
                  <Search size={15} className="text-white/35" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={tL(lang, "Buscar en la clase", "Search the class")}
                    className="min-w-0 flex-1 bg-transparent py-2 text-[13px] text-white placeholder:text-white/30 focus:outline-none"
                  />
                </div>
              </div>
              <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
                {filteredCaps.map((c, i) => {
                  const t = textIn(c, ccLang);
                  const isNow = current === c;
                  return (
                    <button
                      key={`${c.t}-${i}`}
                      type="button"
                      onClick={() => seek(Math.max(0, c.t - 0.3), true)}
                      className={`block w-full rounded-xl px-3 py-2 text-left transition-colors ${isNow ? "bg-blue-500/15" : "hover:bg-white/[0.04]"}`}
                    >
                      <span className="text-[11px] font-semibold tabular-nums text-blue-300">{formatClock(c.t)}</span>
                      {c.speaker && <span className="ml-2 text-[11px] text-white/45">{c.speaker}</span>}
                      <span className="block text-[13px] leading-relaxed text-white/85">{t.main}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {!chatUntilNow.length && <p className="text-center text-[13px] text-white/40">{tL(lang, "Los mensajes aparecen a medida que avanza la clase.", "Messages appear as the class plays.")}</p>}
              {chatUntilNow.map((m, i) => (
                <div key={i}>
                  <p className="text-[12px] font-semibold text-white/80">
                    {m.name} <span className="font-normal tabular-nums text-white/30">{formatClock(m.t)}</span>
                  </p>
                  <p className="text-[13px] leading-relaxed text-white/75">{textIn(m, ccLang).main}</p>
                </div>
              ))}
            </div>
          )}
        </aside>
      )}
      <style>{`@keyframes lkrise { 0% { transform: translateY(0) scale(.6); opacity: 0 } 15% { opacity: 1 } 100% { transform: translateY(-300px) scale(1); opacity: 0 } }`}</style>
    </div>
  );
}

// ------------------------------------------------------------------------------------------
export default function BunkerPlayer({
  recordingId,
  videoUrl,
  lang = "es",
  title,
}: {
  recordingId?: string;
  videoUrl?: string;
  lang?: string;
  title?: string;
  // Props viejas (ya no se usan)
  roomId?: string;
  initialLang?: string;
  supabase?: unknown;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!recordingId && !videoUrl) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(90%_90%_at_30%_20%,rgb(var(--brand-700)/0.45),#07070a)] ring-1 ring-white/10 transition hover:ring-blue-400/50"
        aria-label={tL(lang, "Ver la repetición", "Watch the replay")}
      >
        <span className="rounded-full bg-white/15 p-5 backdrop-blur transition-transform group-hover:scale-110">
          <Play size={28} className="ml-0.5 fill-white text-white" />
        </span>
        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white/85">
          {recordingId ? tL(lang, "Repetición con subtítulos", "Replay with captions") : tL(lang, "Video de la clase", "Class video")}
        </span>
      </button>
      {open && mounted && createPortal(<Theater recordingId={recordingId} videoUrl={videoUrl} lang={lang} title={title} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}
