"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useAudioPlayback,
  useConnectionState,
  useLocalParticipant,
  useLocalParticipantPermissions,
  useMediaDeviceSelect,
  useParticipantAttributes,
  useParticipants,
  useRoomContext,
  useRoomInfo,
} from "@livekit/components-react";
import {
  ConnectionState,
  DisconnectReason,
  RoomEvent,
  Track,
  VideoPresets,
  type Participant,
  type RoomOptions,
} from "livekit-client";
import {
  BarChart3,
  Captions,
  CaptionsOff,
  Check,
  ChevronUp,
  Hand,
  Languages,
  Link2,
  Loader2,
  Maximize,
  MessageSquare,
  Mic,
  MicOff,
  Minimize,
  MonitorOff,
  MonitorUp,
  MoreHorizontal,
  PhoneOff,
  PictureInPicture2,
  Radio,
  ShieldCheck,
  Smile,
  Sparkles,
  Timer,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { tL } from "@/lib/languages";
import { liveApi } from "./api";
import { isHost, useBus } from "./bus";
import { LIVE_LANGS, defaultLiveLang, liveLang } from "./langs";
import { type JoinChoices, PreJoin, loadChoices, saveChoices } from "./PreJoin";
import { Stage } from "./Stage";
import { CaptionsOverlay } from "./CaptionsOverlay";
import { ChatPanel } from "./ChatPanel";
import { type ModAction, PeoplePanel } from "./PeoplePanel";
import { InsightsPanel } from "./InsightsPanel";
import { PollPanel, PollView } from "./PollPanel";
import { REACTIONS, ReactionsLayer, useReactions } from "./Reactions";
import { useCaptions } from "./useCaptions";
import { useInterpreter } from "./useInterpreter";
import { useLiveChat } from "./useLiveChat";
import { useHostTools } from "./useHostTools";
import { useRecorder } from "./useRecorder";
import { type BgMode, useBackground } from "./useBackground";
import { DockButton, MenuItem, Popover, formatClock } from "./ui";
import { useWallet } from "@/context/WalletContext";

/**
 * 🎥 Sala en vivo de Umbral.
 * Video y audio en tiempo real (LiveKit/WebRTC), subtítulos y voz traducidos con IA, chat que se
 * traduce solo, encuestas, manos levantadas, modo clase, grabación con subtítulos para la
 * repetición, resumen con IA para quien llega tarde, archivos y enlaces en vivo.
 */

type Session = {
  token: string;
  serverUrl: string;
  role: "host" | "member";
  name: string;
  identity: string;
  ownerId: string;
  kind: "community" | "event";
  title: string;
  communityId: string;
  eventId: string | null;
  classroom: boolean;
  recordingId: string | null;
};

type Panel = "chat" | "people" | "ai" | "poll";

const ROOM_OPTIONS: RoomOptions = {
  adaptiveStream: true,
  dynacast: true,
  disconnectOnPageLeave: true,
  publishDefaults: { simulcast: true, dtx: true, red: true },
  videoCaptureDefaults: { resolution: VideoPresets.h720.resolution },
  audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
};

function parseMeta(md?: string) {
  try {
    const m = md ? JSON.parse(md) : {};
    return { classroom: m?.classroom === true, recordingId: typeof m?.recordingId === "string" ? m.recordingId : null };
  } catch {
    return { classroom: false, recordingId: null };
  }
}

function errorText(code: string, lang: string) {
  switch (code) {
    case "NO_AUTORIZADO":
      return tL(lang, "Inicia sesión para entrar a la sala en vivo.", "Log in to join the live room.");
    case "NO_ACCESS":
      return tL(lang, "Esta clase es para miembros o para quienes compraron la entrada.", "This class is for members or ticket holders.");
    case "SALA_NO_CONFIGURADA":
      return tL(lang, "La sala en vivo no está disponible en este momento.", "The live room isn't available right now.");
    case "NO_ROOM":
    case "BAD_ROOM":
      return tL(lang, "Esta sala ya no existe.", "This room no longer exists.");
    default:
      return tL(lang, "No pudimos abrir la sala. Revisa tu conexión e inténtalo de nuevo.", "We couldn't open the room. Check your connection and try again.");
  }
}

async function requestSession(room: string, c?: Pick<JoinChoices, "listen" | "speak">) {
  return liveApi<Session>("token", { room, lang: c?.listen, speak: c?.speak });
}

// ------------------------------------------------------------------------------------------
// Menús de dispositivos
// ------------------------------------------------------------------------------------------
function DeviceList({ kind, lang, onPicked }: { kind: MediaDeviceKind; lang: string; onPicked: () => void }) {
  const room = useRoomContext();
  const { devices, activeDeviceId, setActiveMediaDevice } = useMediaDeviceSelect({ kind, room });
  if (!devices.length) return <p className="px-3 py-2 text-[12px] text-white/40">{tL(lang, "No hay otros dispositivos.", "No other devices.")}</p>;
  return (
    <>
      {devices.map((d, i) => (
        <MenuItem
          key={d.deviceId || i}
          active={d.deviceId === activeDeviceId}
          icon={d.deviceId === activeDeviceId ? <Check size={14} /> : <span className="inline-block w-[14px]" />}
          onClick={() => {
            setActiveMediaDevice(d.deviceId).catch(() => {});
            onPicked();
          }}
        >
          <span className="line-clamp-1">{d.label || `${kind} ${i + 1}`}</span>
        </MenuItem>
      ))}
    </>
  );
}

/** Reloj que se actualiza solo (así la sala entera no se vuelve a pintar cada segundo). */
function Clock({ from, to }: { from?: number; to?: number }) {
  const [, setT] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setT((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const secs = to ? Math.max(0, (to - Date.now()) / 1000) : from ? (Date.now() - from) / 1000 : 0;
  return <span className="tabular-nums">{formatClock(secs)}</span>;
}

function supportsOutputSelection() {
  return typeof window !== "undefined" && typeof (HTMLMediaElement.prototype as any).setSinkId === "function";
}

// ------------------------------------------------------------------------------------------
// La sala (dentro de LiveKit)
// ------------------------------------------------------------------------------------------
function RoomShell({
  session,
  choices,
  lang,
  roomName,
  inviteUrl,
  immersive,
  setImmersive,
  onLeave,
  simulated,
  autoImmersive,
}: {
  session: Session;
  choices: JoinChoices;
  lang: string;
  roomName: string;
  inviteUrl?: string;
  immersive: boolean;
  setImmersive: (v: boolean) => void;
  onLeave: (reason?: "ended" | "left") => void;
  simulated: boolean;
  autoImmersive: boolean;
}) {
  const room = useRoomContext();
  const connection = useConnectionState();
  const participants = useParticipants();
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled, isScreenShareEnabled } = useLocalParticipant();
  const perms = useLocalParticipantPermissions();
  const { metadata } = useRoomInfo();
  const { attributes: myAttrs } = useParticipantAttributes({ participant: localParticipant });
  const { canPlayAudio, startAudio } = useAudioPlayback(room);
  const meta = useMemo(() => parseMeta(metadata), [metadata]);
  const amHost = session.role === "host";
  const me = useMemo(() => ({ identity: localParticipant.identity || session.identity, name: session.name, host: amHost }), [localParticipant.identity, session.identity, session.name, amHost]);

  const bus = useBus(room);
  const ttsUntil = useRef(0);
  const [listen, setListen] = useState(choices.listen);
  const [speak, setSpeak] = useState(choices.speak);
  const [ccOn, setCcOn] = useState(choices.captions);
  const [voiceOn, setVoiceOn] = useState(choices.voice);
  const [genCaptions, setGenCaptions] = useState(true);
  const [showOriginal, setShowOriginal] = useState(true);
  const [capSize, setCapSize] = useState<"s" | "m" | "l">("m");
  const [bg, setBg] = useState<BgMode>(choices.bg);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [effect, setEffect] = useState<"none" | "night" | "thermal">("none");
  const [focusMode, setFocusMode] = useState(false);
  const [menu, setMenu] = useState<null | "mic" | "cam" | "react" | "lang" | "more" | "leave">(null);
  const [unread, setUnread] = useState(0);
  const [joinedAt] = useState(Date.now());
  const panelRef = useRef(panel);
  panelRef.current = panel;

  // Panel abierto por defecto en pantallas grandes
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 1100) setPanel("chat");
  }, []);

  const interpreter = useInterpreter({ room, enabled: voiceOn, listen, ttsUntilRef: ttsUntil });

  // 🎧 Asistencia: a los 10 minutos dentro de la sala el servidor lo comprueba con LiveKit y suma
  // energía (una vez por clase y día). Si hubo reconexión, se reintenta cada 5 minutos.
  const wallet = useWallet();
  const attendedRef = useRef(false);
  useEffect(() => {
    if (simulated || attendedRef.current || connection !== ConnectionState.Connected) return;
    let tries = 0;
    let interval: ReturnType<typeof setInterval> | null = null;
    const attempt = async () => {
      if (attendedRef.current || tries >= 6) {
        if (interval) clearInterval(interval);
        return;
      }
      tries++;
      const res = await liveApi<{ ok?: boolean; first?: boolean }>("attend", { room: roomName });
      if (res.ok && res.data?.ok) {
        attendedRef.current = true;
        if (interval) clearInterval(interval);
        if (res.data.first) {
          toast.success(tL(lang, "Asistencia registrada: +50 de energía.", "Attendance recorded: +50 energy."), { icon: "🎧" });
          wallet.refresh();
        }
      }
    };
    const first = setTimeout(() => {
      attempt();
      interval = setInterval(attempt, 5 * 60_000);
    }, 10.5 * 60_000);
    return () => {
      clearTimeout(first);
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection, roomName, simulated]);
  const captions = useCaptions({
    room, bus, roomName, me, speak, listen, generate: genCaptions, micOn: isMicrophoneEnabled, recordingId: meta.recordingId,
    ttsUntilRef: ttsUntil, onFinal: interpreter.onFinal, simulated,
  });
  const chat = useLiveChat({
    room, bus, roomName, me, speak, recordingId: meta.recordingId,
    onIncoming: () => {
      if (panelRef.current !== "chat") setUnread((n) => n + 1);
    },
  });
  const tools = useHostTools({ room, bus, roomName, amHost, myName: me.name, speak });
  const reactions = useReactions(bus, me.name);
  const recorder = useRecorder({
    room, roomName, enabled: amHost,
    onProblem: (code) =>
      toast.error(
        code === "UPLOAD_FAILED"
          ? tL(lang, "Una parte de la grabación no se pudo subir.", "Part of the recording couldn't be uploaded.")
          : tL(lang, "No se pudo grabar en este navegador. Prueba con Chrome o Edge.", "Recording isn't possible in this browser. Try Chrome or Edge."),
      ),
  });
  const bgState = useBackground(room, bg);

  useEffect(() => {
    if (panel === "chat") setUnread(0);
  }, [panel, chat.items.length]);

  // Pruebas de la interfaz sin servidor (modo simulación): nombres e idiomas de ejemplo.
  useEffect(() => {
    if (!simulated) return;
    (window as any).__umbralLive = { room, bus, captions, chat, tools };
  });

  // ---------- Mis datos (idioma, mano) en el servidor ----------
  const pushMe = useCallback(
    async (patch: { lang?: string; speak?: string; hand?: boolean }, tries = 3) => {
      if (simulated) return true;
      for (let i = 0; i < tries; i++) {
        const r = await liveApi("me", { room: roomName, ...patch });
        if (r.ok) return true;
        if (r.status !== 409 && r.status !== 429) return false;
        await new Promise((res) => setTimeout(res, 800 * (i + 1)));
      }
      return false;
    },
    [roomName, simulated],
  );

  const changeLangs = (next: { listen?: string; speak?: string }) => {
    if (next.listen) setListen(next.listen);
    if (next.speak) setSpeak(next.speak);
    saveChoices({ ...choices, listen: next.listen || listen, speak: next.speak || speak, voice: voiceOn, captions: ccOn, bg });
    pushMe({ lang: next.listen, speak: next.speak });
  };

  const handUp = !!myAttrs?.hand && myAttrs.hand !== "0";
  const [handPending, setHandPending] = useState<boolean | null>(null);
  const handShown = handPending ?? handUp;
  useEffect(() => setHandPending(null), [handUp]);
  const toggleHand = async () => {
    const next = !handShown;
    setHandPending(next);
    const ok = await pushMe({ hand: next });
    if (!ok) {
      setHandPending(null);
      toast.error(tL(lang, "No se pudo levantar la mano. Inténtalo de nuevo.", "Couldn't raise your hand. Try again."));
    }
  };

  // ---------- Permisos (modo clase) ----------
  const canPublishAV = amHost || perms === undefined || (perms.canPublish && (perms.canPublishSources?.length ?? 1) > 0);
  const prevCanPublish = useRef(canPublishAV);
  useEffect(() => {
    if (prevCanPublish.current === canPublishAV) return;
    const had = prevCanPublish.current;
    prevCanPublish.current = canPublishAV;
    if (!had && canPublishAV && meta.classroom) {
      toast.success(tL(lang, "El profe te dio la palabra.", "The host gave you the floor."), {
        action: { label: tL(lang, "Prender micrófono", "Turn on mic"), onClick: () => localParticipant.setMicrophoneEnabled(true).catch(() => {}) },
        duration: 10000,
      });
    } else if (had && !canPublishAV) {
      toast(tL(lang, "Modo clase: levanta la mano para hablar.", "Class mode: raise your hand to speak."));
    }
  }, [canPublishAV, meta.classroom, lang, localParticipant]);

  // Avisos de la sala: grabación, manos levantadas (para el profe)
  const prevRec = useRef(meta.recordingId);
  useEffect(() => {
    if (meta.recordingId && !prevRec.current && !amHost) toast(tL(lang, "La clase se está grabando.", "This class is being recorded."), { icon: "🔴" });
    prevRec.current = meta.recordingId;
  }, [meta.recordingId, amHost, lang]);

  useEffect(() => {
    if (!amHost) return;
    const onAttrs = (changed: Record<string, string>, p: Participant) => {
      if (p.isLocal || !("hand" in changed) || !changed.hand || changed.hand === "0") return;
      toast(tL(lang, "{n} levantó la mano", "{n} raised their hand").replace("{n}", p.name || "?"), {
        icon: "✋",
        action: meta.classroom && p.permissions?.canPublish === false
          ? { label: tL(lang, "Dar la palabra", "Give the floor"), onClick: () => moderate("allow_speak", p) }
          : { label: tL(lang, "Ver", "View"), onClick: () => setPanel("people") },
      });
    };
    room.on(RoomEvent.ParticipantAttributesChanged, onAttrs);
    return () => {
      room.off(RoomEvent.ParticipantAttributesChanged, onAttrs);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, amHost, lang, meta.classroom]);

  // ---------- Moderación ----------
  const moderate = useCallback(
    async (action: ModAction | "mute_all" | "classroom" | "end", p?: Participant, extra: Record<string, unknown> = {}) => {
      if (action === "spotlight" || action === "unspotlight") {
        tools.spotlightFor(action === "spotlight" && p ? p.identity : null);
        return true;
      }
      if (action === "remove" && p && !window.confirm(tL(lang, "¿Sacar a {n} de la sala?", "Remove {n} from the room?").replace("{n}", p.name || "?"))) return false;
      const body: Record<string, unknown> = { room: roomName, action, ...extra };
      if (action === "allow_speak" || action === "deny_speak") {
        body.action = "allow_speak";
        body.allowed = action === "allow_speak";
      }
      if (p) body.identity = p.identity;
      const r = await liveApi("moderate", body);
      if (!r.ok) {
        toast.error(
          r.data?.error === "DETEN_LA_GRABACION"
            ? tL(lang, "Primero detén la grabación.", "Stop the recording first.")
            : tL(lang, "No se pudo hacer. Inténtalo de nuevo.", "That didn't work. Try again."),
        );
        return false;
      }
      return true;
    },
    [lang, roomName, tools],
  );

  const toggleClassroom = async () => {
    const ok = await moderate("classroom", undefined, { enabled: !meta.classroom });
    if (ok) toast.success(!meta.classroom ? tL(lang, "Modo clase activado.", "Class mode on.") : tL(lang, "Modo clase desactivado.", "Class mode off."));
  };

  const muteAll = async () => {
    if (await moderate("mute_all")) toast.success(tL(lang, "Silenciaste a todos.", "Everyone is muted."));
  };

  const endForAll = async () => {
    if (!window.confirm(tL(lang, "¿Terminar la clase para todos?", "End the class for everyone?"))) return;
    if (recorder.state === "recording") {
      toast(tL(lang, "Guardando la grabación…", "Saving the recording…"));
      await recorder.stop();
    }
    if (await moderate("end")) onLeave("ended");
  };

  const leave = async () => {
    if (recorder.state === "recording") {
      if (!window.confirm(tL(lang, "Estás grabando. Si sales, la grabación se detiene y se publica. ¿Salir?", "You're recording. Leaving stops and publishes it. Leave?"))) return;
      await recorder.stop();
    }
    room.disconnect().catch(() => {});
    onLeave("left");
  };

  // ---------- Controles ----------
  const toggleMic = async () => {
    if (!canPublishAV) {
      toast(tL(lang, "Modo clase: levanta la mano y el profe te da la palabra.", "Class mode: raise your hand and the host will give you the floor."));
      return;
    }
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } catch {
      toast.error(tL(lang, "No se pudo usar el micrófono. Revisa los permisos del navegador.", "Couldn't use the mic. Check browser permissions."));
    }
  };
  const toggleCam = async () => {
    if (!canPublishAV) {
      toast(tL(lang, "Modo clase: solo el profe y quien tenga la palabra prenden cámara.", "Class mode: only the host and whoever has the floor can turn on camera."));
      return;
    }
    try {
      await localParticipant.setCameraEnabled(!isCameraEnabled);
    } catch {
      toast.error(tL(lang, "No se pudo usar la cámara. Revisa los permisos del navegador.", "Couldn't use the camera. Check browser permissions."));
    }
  };
  const toggleShare = async () => {
    try {
      await localParticipant.setScreenShareEnabled(!isScreenShareEnabled, { audio: true, selfBrowserSurface: "exclude", surfaceSwitching: "include", systemAudio: "include" } as any);
    } catch (e: any) {
      if (e?.name !== "NotAllowedError") toast.error(tL(lang, "No se pudo compartir la pantalla.", "Couldn't share the screen."));
    }
  };
  const toggleVoice = () => {
    const next = !voiceOn;
    if (next) interpreter.unlock();
    setVoiceOn(next);
    if (next && isMicrophoneEnabled) toast(tL(lang, "Usa audífonos para que tu micrófono no repita la voz traducida.", "Use headphones so your mic doesn't pick up the translated voice."), { icon: "🎧" });
  };
  const toggleRecording = async () => {
    if (recorder.state === "recording") {
      const id = toast.loading(tL(lang, "Guardando la grabación…", "Saving the recording…"));
      await recorder.stop();
      toast.success(tL(lang, "Listo: la grabación queda en Eventos con subtítulos.", "Done: the recording is in Events with captions."), { id });
    } else if (recorder.state === "idle") {
      if (!recorder.supported) {
        toast.error(tL(lang, "Este navegador no puede grabar. Prueba con Chrome o Edge en computador.", "This browser can't record. Try Chrome or Edge on a computer."));
        return;
      }
      const ok = await recorder.start();
      if (ok) toast.success(tL(lang, "Grabando. Todos ven el aviso de grabación.", "Recording. Everyone sees the recording notice."));
    }
  };
  const sendReaction = (code: string) => {
    if (reactions.send(code) && meta.recordingId) {
      liveApi("chat", { room: roomName, kind: "reaction", reaction: code, recordingId: meta.recordingId });
    }
  };
  const copyInvite = async () => {
    const url = inviteUrl || (typeof window !== "undefined" ? window.location.href : "");
    try {
      await navigator.clipboard.writeText(url);
      toast.success(tL(lang, "Enlace copiado. Quien lo abra entra directo a esta sala.", "Link copied. Anyone who opens it goes straight to this room."));
    } catch {
      toast(url);
    }
  };
  const pip = async () => {
    const videos = Array.from(document.querySelectorAll<HTMLVideoElement>("[data-lk-room] video"));
    const v = videos.find((x) => x.videoWidth > 0 && x.closest("[data-speaking='true']")) || videos.find((x) => x.videoWidth > 0);
    if (!v || !(document as any).pictureInPictureEnabled) {
      toast(tL(lang, "No hay video para ver en ventana flotante.", "There's no video for picture-in-picture."));
      return;
    }
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      await v.requestPictureInPicture();
    } catch {
      /* nada */
    }
  };
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    onFs();
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);
  const expanded = autoImmersive ? fullscreen : immersive;
  const toggleImmersive = async () => {
    // Sala abierta desde un evento: ya ocupa toda la ventana; el botón solo pone/quita pantalla completa.
    const next = !expanded;
    if (!autoImmersive) setImmersive(next);
    try {
      if (next && !document.fullscreenElement) await document.documentElement.requestFullscreen?.();
      if (!next && document.fullscreenElement) await document.exitFullscreen?.();
    } catch {
      /* el modo inmersivo funciona igual sin pantalla completa */
    }
  };

  // Atajos de teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || el?.closest("input,textarea,select,[contenteditable='true']")) return;
      const k = e.key.toLowerCase();
      if (k === "m") toggleMic();
      else if (k === "v") toggleCam();
      else if (k === "h") toggleHand();
      else if (k === "c") setCcOn((v) => !v);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Asistencia (para el profe): quién entró, cuándo y cuántos minutos estuvo.
  const attendance = useRef(new Map<string, { name: string; first: number; last: number; total: number; since: number | null }>());
  useEffect(() => {
    if (!amHost) return;
    const t = Date.now();
    const present = new Set<string>();
    participants.forEach((p) => {
      if (p.isLocal) return;
      present.add(p.identity);
      const a = attendance.current.get(p.identity) || { name: p.name || "?", first: t, last: t, total: 0, since: null };
      if (a.since === null) a.since = t;
      if (p.name) a.name = p.name;
      a.last = t;
      attendance.current.set(p.identity, a);
    });
    attendance.current.forEach((a, id) => {
      if (!present.has(id) && a.since !== null) {
        a.total += t - a.since;
        a.since = null;
        a.last = t;
      }
    });
  }, [participants, amHost]);
  const downloadAttendance = () => {
    const fmt = (ms: number) => new Date(ms).toLocaleString();
    const rows = Array.from(attendance.current.values())
      .sort((a, b) => a.first - b.first)
      .map((a) => {
        const minutes = Math.round((a.total + (a.since !== null ? Date.now() - a.since : 0)) / 60000);
        const left = a.since !== null ? tL(lang, "Sigue en la sala", "Still in the room") : fmt(a.last);
        return [a.name, fmt(a.first), left, String(minutes)].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",");
      });
    const header = [tL(lang, "Nombre", "Name"), tL(lang, "Entró", "Joined"), tL(lang, "Salió", "Left"), tL(lang, "Minutos en clase", "Minutes in class")].join(",");
    const blob = new Blob(["\uFEFF" + [header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `asistencia-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const hostIds = useMemo(() => new Set(participants.filter((p) => isHost(p)).map((p) => p.identity)), [participants]);
  const hands = participants.filter((p) => p.attributes?.hand && p.attributes.hand !== "0").length;
  const recordingByMe = recorder.state === "recording" || recorder.state === "stopping";
  const reconnecting = connection === ConnectionState.Reconnecting || connection === ConnectionState.SignalReconnecting;
  const mustRaiseHand = meta.classroom && !amHost && !canPublishAV;
  const captionWarning =
    genCaptions && isMicrophoneEnabled && (captions.status === "unsupported" || captions.status === "blocked")
      ? captions.status === "unsupported"
        ? tL(lang, "Tu navegador no genera subtítulos de tu voz. Usa Chrome o Edge para que te entiendan en otros idiomas.", "Your browser can't caption your voice. Use Chrome or Edge so others can understand you in their language.")
        : tL(lang, "El navegador bloqueó el reconocimiento de voz: tus palabras no se están traduciendo.", "The browser blocked speech recognition: your words aren't being translated.")
      : "";

  const panelTitle: Record<Panel, string> = {
    chat: tL(lang, "Chat", "Chat"),
    people: tL(lang, "Personas", "People"),
    ai: tL(lang, "IA", "AI"),
    poll: tL(lang, "Encuesta", "Poll"),
  };

  const openPanel = (p: Panel) => setPanel((cur) => (cur === p ? null : p));

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#060609] text-white" data-lk-room>
      {/* Barra superior */}
      <header className="flex shrink-0 items-center gap-3 px-3 pb-2 pt-3 md:px-4">
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-white md:text-[15px]">{session.title || tL(lang, "Sala en vivo", "Live room")}</p>
          <p className="text-[11px] text-white/40">
            {tL(lang, "En vivo", "Live")} <Clock from={joinedAt} />
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {meta.recordingId && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-2.5 py-1 text-[11px] font-semibold text-red-200 ring-1 ring-red-400/30">
              <Radio size={12} className="animate-pulse" /> REC{recordingByMe && recorder.startedAt ? <>{" "}<Clock from={recorder.startedAt} /></> : null}
            </span>
          )}
          {meta.classroom && (
            <span className="hidden items-center gap-1.5 rounded-full bg-blue-500/15 px-2.5 py-1 text-[11px] font-semibold text-blue-200 ring-1 ring-blue-400/30 sm:inline-flex">
              <ShieldCheck size={12} /> {tL(lang, "Modo clase", "Class mode")}
            </span>
          )}
          {tools.timer && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-300/30">
              <Timer size={12} /> {tools.timer.label} <Clock to={tools.timer.endsAt} />
            </span>
          )}
          <button
            type="button"
            onClick={() => openPanel("people")}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[12px] font-medium text-white/80 hover:bg-white/[0.1]"
            aria-label={tL(lang, "Personas", "People")}
          >
            <Users size={13} /> {participants.length}
          </button>
          <button
            type="button"
            onClick={copyInvite}
            className="hidden rounded-full bg-white/[0.06] p-2 text-white/70 hover:bg-white/[0.1] hover:text-white sm:inline-flex"
            aria-label={tL(lang, "Copiar enlace de invitación", "Copy invite link")}
            title={tL(lang, "Copiar enlace de invitación", "Copy invite link")}
          >
            <Link2 size={14} />
          </button>
          <button
            type="button"
            onClick={toggleImmersive}
            className="rounded-full bg-white/[0.06] p-2 text-white/70 hover:bg-white/[0.1] hover:text-white"
            aria-label={expanded ? tL(lang, "Salir de pantalla completa", "Exit full screen") : tL(lang, "Pantalla completa", "Full screen")}
            title={expanded ? tL(lang, "Salir de pantalla completa", "Exit full screen") : tL(lang, "Pantalla completa", "Full screen")}
          >
            {expanded ? <Minimize size={14} /> : <Maximize size={14} />}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-2 px-2 pb-2 md:gap-3 md:px-3">
        {/* Escenario */}
        <section className="relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-[22px] bg-[radial-gradient(120%_70%_at_50%_115%,rgb(var(--brand-900)/0.45),transparent_62%)] bg-black/40 p-1.5 ring-1 ring-white/[0.05] md:p-2">
          <Stage lang={lang} pinned={pinned} setPinned={setPinned} spotlight={tools.spotlight} effect={effect} focusMode={focusMode} />
          <ReactionsLayer floating={reactions.floating} />
          {ccOn && (
            <CaptionsOverlay
              lines={captions.lines}
              listen={listen}
              lang={lang}
              showOriginal={showOriginal}
              size={capSize}
              interpreting={voiceOn ? interpreter.speaking : null}
            />
          )}
          {tools.poll && tools.poll.open && panel !== "poll" && (
            <div className="absolute right-3 top-3 z-30 w-[min(320px,calc(100%-24px))] rounded-2xl bg-[#0e0e13]/95 p-3 shadow-2xl ring-1 ring-blue-400/30 backdrop-blur">
              <PollView poll={tools.poll} listen={listen} lang={lang} myVote={tools.myVote} onVote={tools.vote} compact alwaysResults={amHost} />
            </div>
          )}
          {reconnecting && (
            <div className="absolute left-1/2 top-3 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-amber-400 px-3 py-1.5 text-[12px] font-semibold text-black shadow-lg">
              <Loader2 size={14} className="animate-spin" /> {tL(lang, "Reconectando…", "Reconnecting…")}
            </div>
          )}
          {!canPlayAudio && (
            <button
              type="button"
              onClick={() => startAudio()}
              className="absolute left-1/2 top-1/2 z-40 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-2xl bg-white px-5 py-3 text-[14px] font-semibold text-black shadow-2xl"
            >
              <Volume2 size={18} /> {tL(lang, "Toca para escuchar la clase", "Tap to hear the class")}
            </button>
          )}
        </section>

        {/* Panel lateral (escritorio) / hoja inferior (celular) */}
        {panel && (
          <aside className="fixed inset-x-0 bottom-0 z-[60] flex h-[78%] flex-col overflow-hidden rounded-t-[24px] bg-[#0b0b0f] shadow-[0_-24px_60px_rgba(0,0,0,0.7)] ring-1 ring-white/[0.08] md:static md:z-auto md:h-auto md:w-[340px] md:shrink-0 md:rounded-[22px] md:shadow-none lg:w-[360px]">
            <div className="flex items-center gap-1 border-b border-white/[0.06] px-2 py-2">
              {(["chat", "people", "ai", "poll"] as Panel[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPanel(p)}
                  className={`relative rounded-xl px-3 py-1.5 text-[13px] font-medium transition-colors ${panel === p ? "bg-white/[0.08] text-white" : "text-white/45 hover:text-white"}`}
                >
                  {panelTitle[p]}
                  {p === "chat" && unread > 0 && panel !== "chat" && <span className="ml-1 text-emerald-300">{unread}</span>}
                  {p === "people" && hands > 0 && <span className="ml-1 text-amber-300">✋{hands}</span>}
                  {p === "poll" && tools.poll?.open && <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-blue-400 align-middle" />}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPanel(null)}
                className="ml-auto rounded-xl p-2 text-white/40 hover:bg-white/[0.06] hover:text-white"
                aria-label={tL(lang, "Cerrar panel", "Close panel")}
              >
                <X size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              {panel === "chat" && (
                <ChatPanel
                  items={chat.items}
                  listen={listen}
                  lang={lang}
                  hostIds={hostIds}
                  onSend={chat.send}
                  onSendFile={chat.sendFile}
                  notify={(t) => toast.error(t)}
                />
              )}
              {panel === "people" && (
                <PeoplePanel
                  participants={participants}
                  lang={lang}
                  amHost={amHost}
                  classroom={meta.classroom}
                  spotlight={tools.spotlight}
                  onAction={(a, p) => moderate(a, p)}
                  onToggleClassroom={toggleClassroom}
                  onMuteAll={muteAll}
                  onDownloadAttendance={downloadAttendance}
                />
              )}
              {panel === "ai" && (
                <InsightsPanel
                  roomName={roomName}
                  lang={lang}
                  listen={listen}
                  transcript={captions.transcript}
                  version={captions.transcriptVersion}
                  title={session.title}
                />
              )}
              {panel === "poll" && (
                <PollPanel
                  poll={tools.poll}
                  listen={listen}
                  lang={lang}
                  amHost={amHost}
                  myVote={tools.myVote}
                  onVote={tools.vote}
                  onCreate={tools.createPoll}
                  onClose={tools.closePoll}
                  onClear={tools.clearPoll}
                  onTimer={tools.startTimer}
                  timerActive={!!tools.timer}
                />
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Avisos sobre el dock */}
      {(mustRaiseHand || captionWarning) && (
        <div className="flex shrink-0 justify-center px-3 pb-1">
          <p className="max-w-2xl rounded-full bg-white/[0.06] px-3 py-1.5 text-center text-[12px] text-white/65">
            {mustRaiseHand ? tL(lang, "Modo clase: levanta la mano y el profe te da la palabra.", "Class mode: raise your hand and the host will give you the floor.") : captionWarning}
          </p>
        </div>
      )}

      {/* Dock de controles */}
      <footer className="shrink-0 px-2 pb-3 pt-1 md:px-3">
        <div className="no-scrollbar mx-auto flex max-w-full items-center gap-1.5 overflow-x-auto md:justify-center md:overflow-visible">
          {/* Micrófono */}
          <div className="relative flex shrink-0">
            <DockButton
              icon={isMicrophoneEnabled ? <Mic size={18} /> : <MicOff size={18} />}
              label={isMicrophoneEnabled ? tL(lang, "Silenciar", "Mute") : tL(lang, "Activar micrófono", "Unmute")}
              tone={isMicrophoneEnabled ? "default" : "off"}
              onClick={toggleMic}
              kbd="M"
              className="rounded-r-md"
            />
            <DockButton icon={<ChevronUp size={14} />} label={tL(lang, "Elegir micrófono", "Choose microphone")} onClick={() => setMenu(menu === "mic" ? null : "mic")} className="hidden !min-w-[26px] rounded-l-md !px-1.5 md:flex" />
            <Popover open={menu === "mic"} onClose={() => setMenu(null)} align="left" className="w-72">
              <p className="px-3 pb-1 pt-2 text-[11px] font-semibold text-white/40">{tL(lang, "Micrófono", "Microphone")}</p>
              <DeviceList kind="audioinput" lang={lang} onPicked={() => setMenu(null)} />
              {supportsOutputSelection() && (
                <>
                  <p className="px-3 pb-1 pt-3 text-[11px] font-semibold text-white/40">{tL(lang, "Parlante", "Speaker")}</p>
                  <DeviceList kind="audiooutput" lang={lang} onPicked={() => setMenu(null)} />
                </>
              )}
            </Popover>
          </div>
          {/* Cámara */}
          <div className="relative flex shrink-0">
            <DockButton
              icon={isCameraEnabled ? <Video size={18} /> : <VideoOff size={18} />}
              label={isCameraEnabled ? tL(lang, "Apagar cámara", "Turn off camera") : tL(lang, "Prender cámara", "Turn on camera")}
              tone={isCameraEnabled ? "default" : "off"}
              onClick={toggleCam}
              kbd="V"
              className="rounded-r-md"
            />
            <DockButton icon={<ChevronUp size={14} />} label={tL(lang, "Cámara y fondo", "Camera and background")} onClick={() => setMenu(menu === "cam" ? null : "cam")} className="hidden !min-w-[26px] rounded-l-md !px-1.5 md:flex" />
            <Popover open={menu === "cam"} onClose={() => setMenu(null)} align="left" className="w-72">
              <p className="px-3 pb-1 pt-2 text-[11px] font-semibold text-white/40">{tL(lang, "Cámara", "Camera")}</p>
              <DeviceList kind="videoinput" lang={lang} onPicked={() => setMenu(null)} />
              <p className="px-3 pb-1 pt-3 text-[11px] font-semibold text-white/40">{tL(lang, "Fondo", "Background")}</p>
              {([
                ["none", tL(lang, "Sin efecto", "No effect")],
                ["blur", tL(lang, "Desenfocar", "Blur")],
                ["blur-strong", tL(lang, "Desenfoque fuerte", "Strong blur")],
                ["umbral", tL(lang, "Fondo Umbral", "Umbral background")],
              ] as Array<[BgMode, string]>).map(([v, label]) => (
                <MenuItem key={v} active={bg === v} icon={bg === v ? <Check size={14} /> : <span className="inline-block w-[14px]" />} onClick={() => setBg(v)}>
                  {label}
                </MenuItem>
              ))}
              {bgState.supported === false && (
                <p className="px-3 pb-2 text-[11px] text-amber-200/80">{tL(lang, "Tu navegador no permite efectos de fondo.", "Your browser doesn't support background effects.")}</p>
              )}
            </Popover>
          </div>
          {amHost && (
            <DockButton
              icon={isScreenShareEnabled ? <MonitorOff size={18} /> : <MonitorUp size={18} />}
              label={isScreenShareEnabled ? tL(lang, "Dejar de compartir", "Stop sharing") : tL(lang, "Compartir pantalla", "Share screen")}
              active={isScreenShareEnabled}
              tone="accent"
              onClick={toggleShare}
              className="hidden sm:flex"
            />
          )}
          <DockButton
            icon={<Hand size={18} />}
            label={handShown ? tL(lang, "Bajar la mano", "Lower hand") : tL(lang, "Levantar la mano", "Raise hand")}
            active={handShown}
            onClick={toggleHand}
            kbd="H"
            className={handShown ? "!bg-amber-400 !text-black" : ""}
          />
          <div className="relative shrink-0">
            <DockButton icon={<Smile size={18} />} label={tL(lang, "Reaccionar", "React")} noTip={menu === "react"} onClick={() => setMenu(menu === "react" ? null : "react")} />
            <Popover open={menu === "react"} onClose={() => setMenu(null)}>
              <div className="flex gap-1">
                {REACTIONS.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => sendReaction(r.code)}
                    className="rounded-xl p-2 text-[24px] leading-none transition-transform hover:scale-125 hover:bg-white/[0.06]"
                    aria-label={r.code}
                  >
                    {r.emoji}
                  </button>
                ))}
              </div>
            </Popover>
          </div>

          <span className="mx-1 hidden h-7 w-px shrink-0 bg-white/10 md:block" />

          <DockButton
            icon={ccOn ? <Captions size={18} /> : <CaptionsOff size={18} />}
            label={ccOn ? tL(lang, "Ocultar subtítulos", "Hide captions") : tL(lang, "Mostrar subtítulos", "Show captions")}
            active={ccOn}
            tone="accent"
            onClick={() => setCcOn((v) => !v)}
            kbd="C"
          />
          <DockButton
            icon={voiceOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
            label={voiceOn ? tL(lang, "Apagar voz traducida", "Turn off translated voice") : tL(lang, "Prender voz traducida", "Turn on translated voice")}
            active={voiceOn}
            tone="accent"
            onClick={toggleVoice}
            disabled={!interpreter.supported}
          />
          <div className="relative shrink-0">
            <DockButton
              icon={
                <span className="flex items-center gap-1.5 text-[13px] font-semibold">
                  <Languages size={16} /> {liveLang(listen).code.toUpperCase()}
                </span>
              }
              label={tL(lang, "Idiomas", "Languages")}
              noTip={menu === "lang"}
              onClick={() => setMenu(menu === "lang" ? null : "lang")}
            />
            <Popover open={menu === "lang"} onClose={() => setMenu(null)} className="w-[300px]">
              <div className="grid grid-cols-2 gap-2 p-1">
                <div>
                  <p className="px-2 pb-1 pt-1 text-[11px] font-semibold text-white/40">{tL(lang, "Quiero escuchar en", "I want to hear")}</p>
                  <div className="max-h-64 overflow-y-auto">
                    {LIVE_LANGS.map((l) => (
                      <MenuItem key={l.code} active={listen === l.code} onClick={() => changeLangs({ listen: l.code })}>
                        {l.flag} {l.name}
                      </MenuItem>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="px-2 pb-1 pt-1 text-[11px] font-semibold text-white/40">{tL(lang, "Hablo en", "I speak")}</p>
                  <div className="max-h-64 overflow-y-auto">
                    {LIVE_LANGS.map((l) => (
                      <MenuItem key={l.code} active={speak === l.code} onClick={() => changeLangs({ speak: l.code })}>
                        {l.flag} {l.name}
                      </MenuItem>
                    ))}
                  </div>
                </div>
              </div>
            </Popover>
          </div>

          <span className="mx-1 hidden h-7 w-px shrink-0 bg-white/10 md:block" />

          <DockButton icon={<MessageSquare size={18} />} label={tL(lang, "Chat", "Chat")} active={panel === "chat"} onClick={() => openPanel("chat")} badge={panel === "chat" ? null : unread || null} />
          <DockButton icon={<Users size={18} />} label={tL(lang, "Personas", "People")} active={panel === "people"} onClick={() => openPanel("people")} badge={hands || null} />
          <DockButton icon={<Sparkles size={18} />} label={tL(lang, "Asistente IA", "AI assistant")} active={panel === "ai"} onClick={() => openPanel("ai")} className="hidden sm:flex" />
          <DockButton icon={<BarChart3 size={18} />} label={tL(lang, "Encuestas", "Polls")} active={panel === "poll"} onClick={() => openPanel("poll")} className="hidden sm:flex" />

          <div className="relative shrink-0">
            <DockButton icon={<MoreHorizontal size={18} />} label={tL(lang, "Más opciones", "More options")} noTip={menu === "more"} onClick={() => setMenu(menu === "more" ? null : "more")} />
            <Popover open={menu === "more"} onClose={() => setMenu(null)} align="right" className="w-72">
              {amHost && (
                <MenuItem icon={isScreenShareEnabled ? <MonitorOff size={15} /> : <MonitorUp size={15} />} onClick={() => (setMenu(null), toggleShare())} active={isScreenShareEnabled}>
                  {isScreenShareEnabled ? tL(lang, "Dejar de compartir", "Stop sharing") : tL(lang, "Compartir pantalla", "Share screen")}
                </MenuItem>
              )}
              <MenuItem icon={<Sparkles size={15} />} onClick={() => (setMenu(null), openPanel("ai"))}>
                {tL(lang, "Asistente IA y transcripción", "AI assistant and transcript")}
              </MenuItem>
              <MenuItem icon={<BarChart3 size={15} />} onClick={() => (setMenu(null), openPanel("poll"))}>
                {amHost ? tL(lang, "Encuestas y pausa", "Polls and break") : tL(lang, "Encuestas", "Polls")}
              </MenuItem>
              <div className="my-1 h-px bg-white/[0.06]" />
              <MenuItem toggle icon={<Users size={15} />} active={focusMode} onClick={() => setFocusMode((v) => !v)}>
                {tL(lang, "Enfocar a quien habla", "Focus on the speaker")}
              </MenuItem>
              <MenuItem toggle icon={<Captions size={15} />} active={showOriginal} onClick={() => setShowOriginal((v) => !v)}>
                {tL(lang, "Mostrar el texto original", "Show original text")}
              </MenuItem>
              <div className="flex items-center gap-1 px-3 py-2">
                <span className="flex-1 text-[12px] text-white/55">{tL(lang, "Tamaño de subtítulos", "Caption size")}</span>
                {(["s", "m", "l"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setCapSize(s)}
                    className={`h-7 w-7 rounded-lg text-[12px] font-semibold ${capSize === s ? "bg-white text-black" : "bg-white/[0.06] text-white/70"}`}
                  >
                    {s === "s" ? "A" : s === "m" ? "A+" : "A++"}
                  </button>
                ))}
              </div>
              <MenuItem toggle icon={<Mic size={15} />} active={genCaptions} onClick={() => setGenCaptions((v) => !v)}>
                {tL(lang, "Traducir lo que yo digo", "Translate what I say")}
              </MenuItem>
              <div className="flex items-center gap-1 px-3 py-2">
                <span className="flex-1 text-[12px] text-white/55">{tL(lang, "Efecto de video", "Video effect")}</span>
                {(["none", "night", "thermal"] as const).map((fx) => (
                  <button
                    key={fx}
                    type="button"
                    onClick={() => setEffect(fx)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-medium ${effect === fx ? "bg-white text-black" : "bg-white/[0.06] text-white/70"}`}
                  >
                    {fx === "none" ? tL(lang, "Normal", "Normal") : fx === "night" ? tL(lang, "Noche", "Night") : tL(lang, "Térmico", "Thermal")}
                  </button>
                ))}
              </div>
              <div className="my-1 h-px bg-white/[0.06]" />
              <MenuItem icon={<PictureInPicture2 size={15} />} onClick={() => (setMenu(null), pip())}>
                {tL(lang, "Ventana flotante", "Picture-in-picture")}
              </MenuItem>
              <MenuItem icon={<Link2 size={15} />} onClick={() => (setMenu(null), copyInvite())}>
                {tL(lang, "Copiar enlace de invitación", "Copy invite link")}
              </MenuItem>
            </Popover>
          </div>

          {amHost && (
            <DockButton
              icon={recorder.state === "starting" || recorder.state === "stopping" ? <Loader2 size={18} className="animate-spin" /> : <Radio size={18} />}
              label={recordingByMe ? tL(lang, "Detener grabación", "Stop recording") : tL(lang, "Grabar la clase", "Record the class")}
              active={recordingByMe}
              tone="rec"
              onClick={toggleRecording}
              disabled={recorder.state === "starting" || recorder.state === "stopping" || (!!meta.recordingId && !recordingByMe)}
              badge={recorder.pending > 1 ? recorder.pending : null}
            />
          )}

          <div className="relative shrink-0">
            <DockButton
              icon={<PhoneOff size={18} />}
              label={amHost ? tL(lang, "Salir o terminar", "Leave or end") : tL(lang, "Salir de la sala", "Leave the room")}
              tone="danger"
              onClick={() => (amHost ? setMenu(menu === "leave" ? null : "leave") : leave())}
              className="px-4"
            />
            {amHost && (
              <Popover open={menu === "leave"} onClose={() => setMenu(null)} align="right" className="w-64">
                <MenuItem icon={<PhoneOff size={15} />} onClick={() => (setMenu(null), leave())}>
                  {tL(lang, "Salir (la clase sigue)", "Leave (class continues)")}
                </MenuItem>
                <MenuItem danger icon={<X size={15} />} onClick={() => (setMenu(null), endForAll())}>
                  {tL(lang, "Terminar la clase para todos", "End the class for everyone")}
                </MenuItem>
              </Popover>
            )}
          </div>
        </div>
      </footer>

      <RoomAudioRenderer />
    </div>
  );
}

// ------------------------------------------------------------------------------------------
// Entrada: pase, vista previa y conexión
// ------------------------------------------------------------------------------------------
export default function LiveRoom({
  roomName,
  lang = "es",
  inviteUrl,
  className = "",
  autoImmersive = false,
  onExit,
}: {
  roomName: string;
  lang?: string;
  inviteUrl?: string;
  className?: string;
  autoImmersive?: boolean;
  onExit?: () => void;
}) {
  const [phase, setPhase] = useState<"loading" | "error" | "prejoin" | "connecting" | "room" | "ended">("loading");
  const [error, setError] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [choices, setChoices] = useState<JoinChoices>(() => loadChoices(defaultLiveLang(lang)));
  const [immersive, setImmersive] = useState(autoImmersive);
  const [endedWhy, setEndedWhy] = useState<"left" | "ended" | "removed" | "duplicate" | "lost">("left");
  const [simulate, setSimulate] = useState<number | undefined>(undefined);
  const reasonRef = useRef<"left" | "ended" | null>(null);

  useEffect(() => {
    const sim = typeof window !== "undefined" ? Number((window as any).__UMBRAL_LIVE_SIM__) : 0;
    if (sim > 0) setSimulate(Math.min(12, Math.floor(sim)));
  }, []);

  // El idioma de la interfaz puede cambiar durante la clase: eso NO debe volver a cargar la sala.
  const langRef = useRef(lang);
  langRef.current = lang;
  const load = useCallback(async () => {
    setPhase("loading");
    const r = await requestSession(roomName, loadChoices(defaultLiveLang(langRef.current)));
    if (!r.ok || !r.data?.token) {
      setError(r.data?.error || "ERROR");
      setPhase("error");
      return;
    }
    setSession(r.data);
    setPhase("prejoin");
  }, [roomName]);

  useEffect(() => {
    load();
  }, [load]);

  // Al abrir la pestaña (o un enlace de invitación), la sala queda a la vista.
  // En celular se abre de una vez a pantalla completa (dentro de la página no cabe bien).
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (autoImmersive) return;
    if (window.innerWidth < 768) {
      setImmersive(true);
      return;
    }
    const t = setTimeout(() => boxRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 350);
    return () => clearTimeout(t);
  }, [autoImmersive]);

  // Salir de pantalla completa del navegador también quita el modo inmersivo
  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement) setImmersive((v) => (autoImmersive ? v : false));
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, [autoImmersive]);

  // En modo inmersivo no se mueve la página de fondo
  useEffect(() => {
    if (!immersive) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [immersive]);

  const join = async (c: JoinChoices) => {
    setChoices(c);
    setPhase("connecting");
    // Pase nuevo con los idiomas elegidos (así todos ven desde el inicio qué idioma hablo y escucho)
    const r = await requestSession(roomName, c);
    if (!r.ok || !r.data?.token) {
      setError(r.data?.error || "ERROR");
      setPhase("error");
      return;
    }
    setSession(r.data);
    reasonRef.current = null;
    // Como Meet/Teams: la clase ocupa toda la ventana mientras estás adentro.
    setImmersive(true);
    setPhase("room");
  };

  const onLeave = (why?: "ended" | "left") => {
    reasonRef.current = why || "left";
    setEndedWhy(why === "ended" ? "ended" : "left");
    setPhase("ended");
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    setImmersive(autoImmersive);
  };

  // OJO: LiveKitRoom vuelve a conectar si cambian estas funciones; por eso son estables (useCallback).
  const onRoomError = useCallback((e: Error) => console.warn("[sala]", e?.message), []);
  const onDeviceFailure = useCallback(
    () => toast.error(tL(lang, "No se pudo abrir la cámara o el micrófono.", "Couldn't open the camera or mic.")),
    [lang],
  );
  const audioOpts = useMemo(
    () => (simulate ? false : choices.micOn ? { deviceId: choices.micId, echoCancellation: true, noiseSuppression: true, autoGainControl: true } : false),
    [simulate, choices.micOn, choices.micId],
  );
  const videoOpts = useMemo(
    () => (simulate ? false : choices.camOn ? { deviceId: choices.camId, resolution: VideoPresets.h720.resolution } : false),
    [simulate, choices.camOn, choices.camId],
  );

  const onDisconnected = useCallback((reason?: DisconnectReason) => {
    if (reasonRef.current) return; // salió por su cuenta
    const why =
      reason === DisconnectReason.ROOM_DELETED || reason === DisconnectReason.ROOM_CLOSED
        ? "ended"
        : reason === DisconnectReason.PARTICIPANT_REMOVED
          ? "removed"
          : reason === DisconnectReason.DUPLICATE_IDENTITY
            ? "duplicate"
            : reason === DisconnectReason.CLIENT_INITIATED
              ? "left"
              : "lost";
    setEndedWhy(why);
    setPhase("ended");
    setImmersive(autoImmersive);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }, [autoImmersive]);

  // Encima de todo el cromo del sitio (barra superior z-7000, códex z-9999)
  const container = immersive
    ? "fixed inset-0 z-[10001] h-[100dvh] w-screen bg-[#060609]"
    : `relative h-full min-h-[560px] w-full overflow-hidden rounded-[28px] bg-[#060609] ring-1 ring-white/[0.06] ${className}`;

  return (
    <div ref={boxRef} className={container}>
      <style>{LIVE_CSS}</style>
      {phase !== "room" && (onExit || (immersive && !autoImmersive)) && (
        <button
          type="button"
          onClick={() => (onExit ? onExit() : setImmersive(false))}
          className="absolute right-3 top-3 z-50 rounded-full bg-white/[0.08] p-2.5 text-white/70 hover:bg-white/[0.14] hover:text-white"
          aria-label={tL(lang, "Cerrar", "Close")}
          title={tL(lang, "Cerrar", "Close")}
        >
          <X size={16} />
        </button>
      )}
      {phase === "loading" && (
        <div className="flex h-full items-center justify-center gap-3 text-[14px] text-white/50">
          <Loader2 size={18} className="animate-spin text-blue-400" /> {tL(lang, "Preparando la sala…", "Getting the room ready…")}
        </div>
      )}
      {phase === "error" && (
        <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
          <p className="max-w-md text-[15px] leading-relaxed text-white/75">{errorText(error, lang)}</p>
          {error === "NO_AUTORIZADO" ? (
            <a href="/login" className="rounded-2xl bg-emerald-500 px-5 py-3 text-[14px] font-semibold text-black hover:bg-emerald-400">
              {tL(lang, "Iniciar sesión", "Log in")}
            </a>
          ) : error !== "NO_ACCESS" ? (
            <button type="button" onClick={load} className="rounded-2xl bg-white/[0.08] px-5 py-3 text-[14px] font-semibold text-white hover:bg-white/[0.12]">
              {tL(lang, "Intentar de nuevo", "Try again")}
            </button>
          ) : null}
        </div>
      )}
      {(phase === "prejoin" || phase === "connecting") && session && (
        <PreJoin
          lang={lang}
          title={session.title}
          kindLabel={session.kind === "event" ? tL(lang, "Clase en vivo", "Live class") : tL(lang, "Sala de la comunidad", "Community room")}
          role={session.role}
          recording={!!session.recordingId}
          initial={choices}
          onJoin={join}
        />
      )}
      {phase === "room" && session && (
        <LiveKitRoom
          token={session.token}
          serverUrl={session.serverUrl}
          connect={!simulate}
          simulateParticipants={simulate}
          audio={audioOpts}
          video={videoOpts}
          options={ROOM_OPTIONS}
          onDisconnected={onDisconnected}
          onError={onRoomError}
          onMediaDeviceFailure={onDeviceFailure}
          className="h-full w-full"
          data-lk-theme="none"
        >
          <RoomShell
            session={session}
            choices={choices}
            lang={lang}
            roomName={roomName}
            inviteUrl={inviteUrl}
            immersive={immersive}
            setImmersive={setImmersive}
            onLeave={onLeave}
            simulated={!!simulate}
            autoImmersive={autoImmersive}
          />
        </LiveKitRoom>
      )}
      {phase === "ended" && (
        <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
          <p className="text-[18px] font-semibold text-white">
            {endedWhy === "ended"
              ? tL(lang, "La clase terminó", "The class has ended")
              : endedWhy === "removed"
                ? tL(lang, "El profe te sacó de la sala", "The host removed you from the room")
                : endedWhy === "duplicate"
                  ? tL(lang, "Entraste desde otra pestaña o dispositivo", "You joined from another tab or device")
                  : endedWhy === "lost"
                    ? tL(lang, "Se perdió la conexión", "The connection was lost")
                    : tL(lang, "Saliste de la sala", "You left the room")}
          </p>
          <p className="max-w-sm text-[13px] leading-relaxed text-white/45">
            {endedWhy === "ended"
              ? tL(lang, "Si se grabó, la encuentras en Eventos con subtítulos en tu idioma.", "If it was recorded, you'll find it in Events with captions in your language.")
              : tL(lang, "Puedes volver a entrar cuando quieras.", "You can rejoin anytime.")}
          </p>
          <div className="flex gap-2">
            {endedWhy !== "ended" && endedWhy !== "removed" && (
              <button type="button" onClick={load} className="rounded-2xl bg-emerald-500 px-5 py-3 text-[14px] font-semibold text-black hover:bg-emerald-400">
                {tL(lang, "Volver a entrar", "Rejoin")}
              </button>
            )}
            {onExit && (
              <button type="button" onClick={onExit} className="rounded-2xl bg-white/[0.08] px-5 py-3 text-[14px] font-semibold text-white hover:bg-white/[0.12]">
                {tL(lang, "Cerrar", "Close")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const LIVE_CSS = `
@keyframes lkrise { 0% { transform: translate(0, 0) scale(.6); opacity: 0 } 12% { opacity: 1; transform: translate(0,-30px) scale(1.05) } 100% { transform: translate(var(--drift, 0px), -340px) scale(1); opacity: 0 } }
@keyframes lkbars { 0%, 100% { transform: scaleY(.35) } 50% { transform: scaleY(1) } }
@keyframes lkfade { from { opacity: 0; transform: translateY(4px) } to { opacity: 1; transform: none } }
.lk-fade-in { animation: lkfade .45s ease-out both; }
@keyframes lkpulse { 0%, 100% { box-shadow: 0 0 0 0 rgb(var(--brand-400) / .55) } 50% { box-shadow: 0 0 0 10px rgb(var(--brand-400) / 0) } }
.lk-fx-night { filter: grayscale(1) brightness(1.2) contrast(1.15) sepia(1) hue-rotate(70deg) saturate(2.2); }
.lk-fx-thermal { filter: invert(1) hue-rotate(180deg) saturate(3) contrast(1.2); }
[data-lk-room] .no-scrollbar::-webkit-scrollbar { display: none; }
[data-lk-room] .no-scrollbar { scrollbar-width: none; }
@media (prefers-reduced-motion: reduce) { [data-lk-room] * { animation-duration: .01ms !important; animation-iteration-count: 1 !important; } }
`;
