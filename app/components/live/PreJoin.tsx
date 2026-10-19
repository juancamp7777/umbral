"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Room, Track, createLocalAudioTrack, createLocalVideoTrack, type LocalAudioTrack, type LocalVideoTrack } from "livekit-client";
import { Captions, ChevronDown, Crown, Loader2, Mic, MicOff, Radio, Sparkles, Video, VideoOff, Volume2 } from "lucide-react";
import { tL } from "@/lib/languages";
import { LIVE_LANGS, liveLang } from "./langs";
import type { BgMode } from "./useBackground";

export type JoinChoices = {
  micOn: boolean;
  camOn: boolean;
  micId?: string;
  camId?: string;
  speak: string;
  listen: string;
  voice: boolean;
  captions: boolean;
  bg: BgMode;
};

const STORE = "umbral-live-choices";

export function loadChoices(defLang: string): JoinChoices {
  const base: JoinChoices = { micOn: true, camOn: true, speak: defLang, listen: defLang, voice: true, captions: true, bg: "none" };
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) {
      const saved = JSON.parse(raw);
      return {
        ...base,
        ...saved,
        speak: liveLang(saved.speak || defLang).code,
        listen: liveLang(saved.listen || defLang).code,
      };
    }
  } catch {
    /* sin almacenamiento */
  }
  return base;
}

export function saveChoices(c: JoinChoices) {
  try {
    localStorage.setItem(STORE, JSON.stringify(c));
  } catch {
    /* sin almacenamiento */
  }
}

function LangSelect({ value, onChange, label, id }: { value: string; onChange: (v: string) => void; label: string; id: string }) {
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1.5 block text-[12px] font-medium text-white/55">{label}</span>
      <span className="relative block">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none rounded-xl bg-white/[0.06] py-3 pl-3 pr-9 text-[14px] text-white ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          {LIVE_LANGS.map((l) => (
            <option key={l.code} value={l.code} className="bg-[#111]">
              {l.flag} {l.name}
            </option>
          ))}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/40" />
      </span>
    </label>
  );
}

function DeviceSelect({ kind, value, onChange, devices, label }: { kind: string; value?: string; onChange: (id: string) => void; devices: MediaDeviceInfo[]; label: string }) {
  if (devices.length < 2) return null;
  return (
    <span className="relative block min-w-0 flex-1">
      <select
        aria-label={label}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none truncate rounded-xl bg-white/[0.06] py-2 pl-3 pr-8 text-[12px] text-white/80 ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-blue-400"
      >
        {devices.map((d, i) => (
          <option key={d.deviceId || i} value={d.deviceId} className="bg-[#111]">
            {d.label || `${kind} ${i + 1}`}
          </option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40" />
    </span>
  );
}

// Frase de ejemplo del "intérprete" (se muestra rotando en la entrada a la sala)
const SAMPLE: Record<string, string> = {
  es: "Bienvenidos a la clase de hoy",
  en: "Welcome to today's class",
  pt: "Bem-vindos à aula de hoje",
  fr: "Bienvenue au cours d'aujourd'hui",
  de: "Willkommen zur heutigen Stunde",
  it: "Benvenuti alla lezione di oggi",
  ru: "Добро пожаловать на сегодняшний урок",
  uk: "Ласкаво просимо на сьогоднішній урок",
  zh: "欢迎来到今天的课",
  ja: "今日の授業へようこそ",
  ko: "오늘 수업에 오신 것을 환영합니다",
  ar: "مرحبًا بكم في درس اليوم",
  hi: "आज की कक्षा में आपका स्वागत है",
};

/** Muestra lo que hace la sala: tú hablas en tu idioma y cada persona te lee en el suyo. */
function InterpreterDemo({ speak, lang }: { speak: string; lang: string }) {
  const targets = LIVE_LANGS.filter((l) => l.code !== speak);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % targets.length), 2200);
    return () => clearInterval(t);
  }, [targets.length]);
  const from = liveLang(speak);
  const to = targets[i % targets.length];
  return (
    <div className="mt-5 overflow-hidden rounded-2xl bg-white/[0.03] px-4 py-3 ring-1 ring-white/[0.07]" aria-hidden>
      <p className="text-[12px] text-white/45">{tL(lang, "Tú hablas en tu idioma; cada persona te lee y te escucha en el suyo.", "You speak your language; everyone reads and hears you in theirs.")}</p>
      <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[14px] leading-snug">
        <span className="min-w-0 text-white/80">
          {from.flag} {SAMPLE[from.code]}
        </span>
        <span className="shrink-0 text-blue-300">→</span>
        <span key={to.code} className="lk-fade-in min-w-0 font-semibold text-white" dir={to.code === "ar" ? "rtl" : undefined}>
          {to.flag} {SAMPLE[to.code]}
        </span>
      </div>
    </div>
  );
}

export function PreJoin({
  lang,
  title,
  kindLabel,
  role,
  recording,
  hostName,
  initial,
  onJoin,
}: {
  lang: string;
  title: string;
  kindLabel: string;
  role: "host" | "member";
  recording: boolean;
  hostName?: string;
  initial: JoinChoices;
  onJoin: (c: JoinChoices) => void;
}) {
  const [c, setC] = useState<JoinChoices>(initial);
  const [cams, setCams] = useState<MediaDeviceInfo[]>([]);
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [videoTrack, setVideoTrack] = useState<LocalVideoTrack | null>(null);
  const [audioTrack, setAudioTrack] = useState<LocalAudioTrack | null>(null);
  const [mediaError, setMediaError] = useState<"" | "denied" | "missing">("");
  const [level, setLevel] = useState(0);
  const [joining, setJoining] = useState(false);
  const videoEl = useRef<HTMLVideoElement>(null);
  const set = (patch: Partial<JoinChoices>) => setC((prev) => ({ ...prev, ...patch }));

  const refreshDevices = useCallback(async () => {
    try {
      const [v, a] = await Promise.all([Room.getLocalDevices("videoinput", false), Room.getLocalDevices("audioinput", false)]);
      setCams(v);
      setMics(a);
    } catch {
      /* nada */
    }
  }, []);

  // Cámara de vista previa
  useEffect(() => {
    if (!c.camOn) {
      setVideoTrack(null);
      return;
    }
    let track: LocalVideoTrack | null = null;
    let cancelled = false;
    createLocalVideoTrack({ deviceId: c.camId, resolution: { width: 1280, height: 720 } })
      .then((t) => {
        if (cancelled) return t.stop();
        track = t;
        setVideoTrack(t);
        setMediaError("");
        refreshDevices();
      })
      .catch((e) => {
        if (cancelled) return;
        setMediaError(e?.name === "NotAllowedError" ? "denied" : "missing");
        set({ camOn: false });
      });
    return () => {
      cancelled = true;
      track?.stop();
    };
  }, [c.camOn, c.camId, refreshDevices]);

  useEffect(() => {
    const el = videoEl.current;
    if (!videoTrack || !el) return;
    videoTrack.attach(el);
    return () => {
      videoTrack.detach(el);
    };
  }, [videoTrack]);

  // Fondo en la vista previa
  useEffect(() => {
    if (!videoTrack) return;
    let cancelled = false;
    (async () => {
      try {
        if (c.bg === "none") {
          if (videoTrack.getProcessor()) await videoTrack.stopProcessor();
          return;
        }
        const mod = await import("@livekit/track-processors");
        if (cancelled || !mod.supportsBackgroundProcessors()) return;
        const { umbralPreviewBg } = await import("./bgImage");
        const opts =
          c.bg === "umbral"
            ? ({ mode: "virtual-background", imagePath: umbralPreviewBg() } as const)
            : ({ mode: "background-blur", blurRadius: c.bg === "blur-strong" ? 22 : 10 } as const);
        const cur = videoTrack.getProcessor() as any;
        if (cur?.switchTo) await cur.switchTo(opts);
        else await videoTrack.setProcessor(mod.BackgroundProcessor(opts, "umbral-bg") as any);
      } catch (e) {
        console.warn("[sala] fondo en vista previa", e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [videoTrack, c.bg]);

  // Micrófono de prueba (medidor de nivel)
  useEffect(() => {
    if (!c.micOn) {
      setAudioTrack(null);
      setLevel(0);
      return;
    }
    let track: LocalAudioTrack | null = null;
    let cancelled = false;
    createLocalAudioTrack({ deviceId: c.micId, echoCancellation: true, noiseSuppression: true, autoGainControl: true })
      .then((t) => {
        if (cancelled) return t.stop();
        track = t;
        setAudioTrack(t);
        refreshDevices();
      })
      .catch((e) => {
        if (cancelled) return;
        setMediaError(e?.name === "NotAllowedError" ? "denied" : "missing");
        set({ micOn: false });
      });
    return () => {
      cancelled = true;
      track?.stop();
    };
  }, [c.micOn, c.micId, refreshDevices]);

  useEffect(() => {
    if (!audioTrack) return;
    let raf = 0;
    let ctx: AudioContext | null = null;
    try {
      ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(new MediaStream([audioTrack.mediaStreamTrack]));
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      const data = new Uint8Array(an.fftSize);
      const loop = () => {
        an.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += ((v - 128) / 128) ** 2;
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
        raf = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      /* sin medidor */
    }
    return () => {
      cancelAnimationFrame(raf);
      ctx?.close().catch(() => {});
    };
  }, [audioTrack]);

  const join = () => {
    setJoining(true);
    saveChoices(c);
    // Se sueltan la cámara y el micrófono de prueba: la sala los vuelve a abrir con lo elegido.
    videoTrack?.stop();
    audioTrack?.stop();
    onJoin({
      ...c,
      camId: c.camId || videoTrack?.mediaStreamTrack.getSettings().deviceId,
      micId: c.micId || audioTrack?.mediaStreamTrack.getSettings().deviceId,
    });
  };

  const bgOptions: Array<{ v: BgMode; label: string }> = [
    { v: "none", label: tL(lang, "Sin efecto", "No effect") },
    { v: "blur", label: tL(lang, "Desenfocar", "Blur") },
    { v: "blur-strong", label: tL(lang, "Desenfoque fuerte", "Strong blur") },
    { v: "umbral", label: tL(lang, "Fondo Umbral", "Umbral background") },
  ];

  return (
    <div className="flex h-full w-full overflow-y-auto overflow-x-hidden bg-[#060609] p-4 md:p-8">
      {/* m-auto centra sin cortar el contenido cuando no cabe (en celular se puede bajar) */}
      <div className="m-auto grid w-full min-w-0 max-w-5xl grid-cols-1 gap-6 md:grid-cols-[1.25fr_1fr] md:gap-10">
        {/* Vista previa */}
        <div className="min-w-0 space-y-3">
          <div className="relative aspect-video overflow-hidden rounded-[24px] bg-[#0d0d12] ring-1 ring-white/[0.08]">
            {videoTrack ? (
              <video ref={videoEl} muted playsInline className="h-full w-full object-cover" style={{ transform: "scaleX(-1)" }} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-white/40">
                <VideoOff size={30} />
                <span className="text-[13px]">{tL(lang, "Cámara apagada", "Camera off")}</span>
              </div>
            )}
            <div className="absolute inset-x-3 bottom-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => set({ micOn: !c.micOn })}
                className={`flex h-11 w-11 items-center justify-center rounded-2xl backdrop-blur transition-colors ${c.micOn ? "bg-white/15 text-white hover:bg-white/25" : "bg-red-500/80 text-white hover:bg-red-500"}`}
                aria-label={c.micOn ? tL(lang, "Apagar micrófono", "Turn off mic") : tL(lang, "Prender micrófono", "Turn on mic")}
              >
                {c.micOn ? <Mic size={18} /> : <MicOff size={18} />}
              </button>
              <button
                type="button"
                onClick={() => set({ camOn: !c.camOn })}
                className={`flex h-11 w-11 items-center justify-center rounded-2xl backdrop-blur transition-colors ${c.camOn ? "bg-white/15 text-white hover:bg-white/25" : "bg-red-500/80 text-white hover:bg-red-500"}`}
                aria-label={c.camOn ? tL(lang, "Apagar cámara", "Turn off camera") : tL(lang, "Prender cámara", "Turn on camera")}
              >
                {c.camOn ? <Video size={18} /> : <VideoOff size={18} />}
              </button>
              {c.micOn && (
                <span className="ml-1 flex h-2 w-28 overflow-hidden rounded-full bg-white/15" aria-label={tL(lang, "Nivel del micrófono", "Mic level")}>
                  <span className="h-full rounded-full bg-emerald-400 transition-[width] duration-75" style={{ width: `${Math.round(level * 100)}%` }} />
                </span>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <DeviceSelect kind={tL(lang, "Micrófono", "Microphone")} label={tL(lang, "Micrófono", "Microphone")} devices={mics} value={c.micId || audioTrack?.mediaStreamTrack.getSettings().deviceId} onChange={(id) => set({ micId: id })} />
            <DeviceSelect kind={tL(lang, "Cámara", "Camera")} label={tL(lang, "Cámara", "Camera")} devices={cams} value={c.camId || videoTrack?.mediaStreamTrack.getSettings().deviceId} onChange={(id) => set({ camId: id })} />
          </div>
          {c.camOn && (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={tL(lang, "Fondo de la cámara", "Camera background")}>
              {bgOptions.map((o) => (
                <button
                  key={o.v}
                  type="button"
                  role="radio"
                  aria-checked={c.bg === o.v}
                  onClick={() => set({ bg: o.v })}
                  className={`rounded-full px-3 py-1.5 text-[12px] transition-colors ${c.bg === o.v ? "bg-white text-black" : "bg-white/[0.06] text-white/70 hover:bg-white/[0.1]"}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
          {mediaError && (
            <p className="rounded-xl bg-amber-400/10 p-3 text-[13px] leading-relaxed text-amber-100">
              {mediaError === "denied"
                ? tL(lang, "El navegador bloqueó la cámara o el micrófono. Tócale al candado de la barra de direcciones, permite el acceso y recarga.", "The browser blocked the camera or mic. Click the lock in the address bar, allow access and reload.")
                : tL(lang, "No encontramos cámara o micrófono. Puedes entrar igual a escuchar y escribir.", "We couldn't find a camera or mic. You can still join to listen and chat.")}
            </p>
          )}
        </div>

        {/* Datos de entrada */}
        <div className="flex min-w-0 flex-col justify-center pb-2">
          <p className="text-[13px] font-medium text-blue-300">{kindLabel}</p>
          <h2 className="mt-1 text-[26px] font-semibold leading-tight tracking-tight text-white md:text-[32px]">{title || tL(lang, "Sala en vivo", "Live room")}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
            {role === "host" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300/10 px-2.5 py-1 font-medium text-amber-200 ring-1 ring-amber-300/25">
                <Crown size={12} /> {tL(lang, "Entras como profe", "You're joining as host")}
              </span>
            ) : (
              hostName && <span className="text-white/45">{tL(lang, "Con {n}", "With {n}").replace("{n}", hostName)}</span>
            )}
            {recording && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-1 font-medium text-red-200 ring-1 ring-red-400/30">
                <Radio size={12} /> {tL(lang, "Esta clase se está grabando", "This class is being recorded")}
              </span>
            )}
          </div>

          <InterpreterDemo speak={c.speak} lang={lang} />

          <div className="mt-5 grid grid-cols-2 gap-3">
            <LangSelect id="lk-speak" label={tL(lang, "Hablo en", "I speak")} value={c.speak} onChange={(v) => set({ speak: v })} />
            <LangSelect id="lk-listen" label={tL(lang, "Quiero escuchar en", "I want to hear")} value={c.listen} onChange={(v) => set({ listen: v })} />
          </div>

          <div className="mt-4 space-y-2">
            <button
              type="button"
              onClick={() => set({ captions: !c.captions })}
              className="flex w-full items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-3 text-left hover:bg-white/[0.07]"
              aria-pressed={c.captions}
            >
              <Captions size={18} className={c.captions ? "text-blue-300" : "text-white/40"} />
              <span className="flex-1">
                <span className="block text-[13px] font-semibold text-white">{tL(lang, "Subtítulos traducidos", "Translated captions")}</span>
                <span className="block text-[12px] text-white/45">{tL(lang, "Lo que dice cada persona, escrito en tu idioma.", "What everyone says, written in your language.")}</span>
              </span>
              <span className={`h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors ${c.captions ? "bg-blue-500" : "bg-white/15"}`}>
                <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${c.captions ? "translate-x-4" : ""}`} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => set({ voice: !c.voice })}
              className="flex w-full items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-3 text-left hover:bg-white/[0.07]"
              aria-pressed={c.voice}
            >
              <Volume2 size={18} className={c.voice ? "text-blue-300" : "text-white/40"} />
              <span className="flex-1">
                <span className="block text-[13px] font-semibold text-white">{tL(lang, "Voz traducida con IA", "AI translated voice")}</span>
                <span className="block text-[12px] text-white/45">{tL(lang, "Un intérprete te lee en voz alta lo que dicen en otro idioma.", "An interpreter reads aloud what's said in other languages.")}</span>
              </span>
              <span className={`h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors ${c.voice ? "bg-blue-500" : "bg-white/15"}`}>
                <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${c.voice ? "translate-x-4" : ""}`} />
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={join}
            disabled={joining}
            className="mt-6 flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-4 text-[15px] font-semibold text-black shadow-[0_18px_40px_-18px_rgb(var(--accent-500))] transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {joining ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            {role === "host" ? tL(lang, "Abrir la clase", "Start the class") : tL(lang, "Entrar a la clase", "Join the class")}
          </button>
          <p className="mt-3 text-center text-[12px] leading-relaxed text-white/35">
            {tL(lang, "Con audífonos se oye mejor y la voz traducida no se cuela en tu micrófono.", "Headphones sound better and keep the translated voice out of your mic.")}
          </p>
        </div>
      </div>
    </div>
  );
}
