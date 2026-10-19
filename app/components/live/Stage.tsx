"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  VideoTrack,
  isTrackReference,
  useConnectionQualityIndicator,
  useIsMuted,
  useIsSpeaking,
  useParticipantAttributes,
  useTracks,
  type TrackReferenceOrPlaceholder,
} from "@livekit/components-react";
import { ConnectionQuality, RoomEvent, Track, type Participant } from "livekit-client";
import { Crown, Hand, MicOff, Pin, PinOff, MonitorUp, Maximize2 } from "lucide-react";
import { tL } from "@/lib/languages";
import { isHost } from "./bus";
import { liveLang } from "./langs";
import { Avatar } from "./ui";

const GAP = 8;

/** Tamaño de mosaico que mejor aprovecha el espacio para N personas (16:9, o 3:4 en celular vertical). */
function bestGrid(n: number, w: number, h: number) {
  const aspect = w && h && w < h ? 3 / 4 : 16 / 9;
  if (n <= 0 || !w || !h) return { cols: 1, rows: 1, tw: 0, th: 0 };
  let best = { cols: 1, rows: n, tw: 0, th: 0, area: 0 };
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const cw = (w - GAP * (cols - 1)) / cols;
    const ch = (h - GAP * (rows - 1)) / rows;
    const tw = Math.min(cw, ch * aspect);
    const th = tw / aspect;
    const area = tw * th;
    if (area > best.area) best = { cols, rows, tw, th, area };
  }
  return { cols: best.cols, rows: best.rows, tw: Math.floor(best.tw), th: Math.floor(best.th) };
}

function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

function QualityBars({ participant }: { participant: Participant }) {
  const { quality } = useConnectionQualityIndicator({ participant });
  const level = quality === ConnectionQuality.Excellent ? 3 : quality === ConnectionQuality.Good ? 2 : quality === ConnectionQuality.Poor ? 1 : 0;
  if (quality === ConnectionQuality.Unknown) return null;
  return (
    <span className="flex items-end gap-[2px]" aria-hidden>
      {[1, 2, 3].map((i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full ${i <= level ? (level === 1 ? "bg-amber-400" : "bg-emerald-400") : "bg-white/20"}`}
          style={{ height: 4 + i * 3 }}
        />
      ))}
    </span>
  );
}

export function Tile({
  trackRef,
  lang,
  pinned,
  onPin,
  variant = "grid",
  handOrder,
  effect,
}: {
  trackRef: TrackReferenceOrPlaceholder;
  lang: string;
  pinned?: boolean;
  onPin?: () => void;
  variant?: "grid" | "main" | "strip";
  handOrder?: number;
  effect?: "none" | "night" | "thermal";
}) {
  const p = trackRef.participant;
  const speaking = useIsSpeaking(p);
  const { attributes } = useParticipantAttributes({ participant: p });
  // Sin "publication": así se vuelve a buscar el micrófono cada vez que cambia (si lo publica después).
  const micRef = useMemo<TrackReferenceOrPlaceholder>(() => ({ participant: p, source: Track.Source.Microphone } as any), [p]);
  const micMuted = useIsMuted(micRef);
  const isScreen = trackRef.source === Track.Source.ScreenShare;
  const videoMuted = useIsMuted(trackRef);
  const showVideo = isTrackReference(trackRef) && !videoMuted;
  const host = isHost(p);
  const speakLang = liveLang(attributes?.speak || attributes?.lang);
  const name = p.name || tL(lang, "Invitado", "Guest");
  const isLocal = p.isLocal;
  const handUp = !!attributes?.hand && attributes.hand !== "0";
  const filter = effect === "night" ? "lk-fx-night" : effect === "thermal" ? "lk-fx-thermal" : "";

  return (
    <div
      className={`group relative h-full w-full overflow-hidden bg-[#0b0b10] ${variant === "strip" ? "rounded-xl" : "rounded-[20px]"} transition-shadow duration-200 ${
        speaking && !isScreen ? "shadow-[0_0_0_2px_rgb(var(--brand-400)),0_0_36px_-6px_rgb(var(--brand-500)/0.7)]" : "shadow-[0_0_0_1px_rgba(255,255,255,0.06)]"
      }`}
      data-speaking={speaking ? "true" : "false"}
      data-identity={p.identity}
    >
      {showVideo ? (
        <VideoTrack
          trackRef={trackRef as any}
          className={`h-full w-full ${filter}`}
          // LiveKit ya voltea la cámara propia (efecto espejo); en grande se ve completa, sin recortar.
          style={isScreen || variant === "main" ? { objectFit: "contain", background: "#000" } : undefined}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(80%_80%_at_50%_30%,rgb(var(--brand-900)/0.35),transparent)]">
          <div className={`rounded-full ${speaking ? "animate-[lkpulse_1.2s_ease-in-out_infinite]" : ""}`}>
            <Avatar id={p.identity} name={name} size={variant === "strip" ? 34 : variant === "main" ? 96 : 64} />
          </div>
        </div>
      )}

      {/* Arriba: profe, mano, fijar */}
      <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {host && !isScreen && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-300/30 backdrop-blur">
              <Crown size={12} /> {tL(lang, "Profe", "Host")}
            </span>
          )}
          {isScreen && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[11px] font-medium text-white/90 backdrop-blur">
              <MonitorUp size={12} /> {tL(lang, "Pantalla de {n}", "{n}'s screen").replace("{n}", name)}
            </span>
          )}
        </div>
        {handUp && !isScreen && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-1 text-[11px] font-bold text-black shadow-lg">
            <Hand size={12} /> {handOrder ? handOrder : ""}
          </span>
        )}
      </div>

      {onPin && variant !== "strip" && (
        <button
          type="button"
          onClick={onPin}
          className="absolute right-2 top-10 rounded-full bg-black/60 p-2 text-white/80 opacity-0 backdrop-blur transition-opacity hover:text-white focus:opacity-100 group-hover:opacity-100"
          aria-label={pinned ? tL(lang, "Dejar de fijar", "Unpin") : tL(lang, "Fijar en grande", "Pin")}
          title={pinned ? tL(lang, "Dejar de fijar", "Unpin") : tL(lang, "Fijar en grande", "Pin")}
        >
          {pinned ? <PinOff size={14} /> : variant === "main" ? <Pin size={14} /> : <Maximize2 size={14} />}
        </button>
      )}

      {/* Abajo: nombre, idioma, micrófono, señal */}
      {!isScreen && (
        <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-black/60 py-1 pl-1.5 pr-2.5 text-[12px] font-medium text-white backdrop-blur">
            {micMuted ? (
              <MicOff size={13} className="shrink-0 text-red-300" />
            ) : (
              <span className={`h-2 w-2 shrink-0 rounded-full ${speaking ? "bg-emerald-400" : "bg-white/40"}`} />
            )}
            <span className="truncate">{isLocal ? `${name} (${tL(lang, "tú", "you")})` : name}</span>
            {variant !== "strip" && (
              <span className="shrink-0 text-white/55" title={tL(lang, "Habla en {l}", "Speaks {l}").replace("{l}", speakLang.name)}>
                {speakLang.flag}
              </span>
            )}
          </span>
          {variant !== "strip" && (
            <span className="rounded-full bg-black/50 px-1.5 py-1 backdrop-blur">
              <QualityBars participant={p} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function Stage({
  lang,
  pinned,
  setPinned,
  spotlight,
  effect,
  focusMode,
}: {
  lang: string;
  pinned: string | null;
  setPinned: (key: string | null) => void;
  spotlight: string | null;
  effect: "none" | "night" | "thermal";
  focusMode: boolean;
}) {
  const tracks = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { updateOnlyOn: [RoomEvent.ActiveSpeakersChanged, RoomEvent.TrackPublished, RoomEvent.TrackUnpublished, RoomEvent.TrackMuted, RoomEvent.TrackUnmuted, RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected, RoomEvent.ParticipantAttributesChanged, RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished, RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed], onlySubscribed: false },
  );
  const keyOf = (t: TrackReferenceOrPlaceholder) => `${t.participant.identity}:${t.source}`;

  // Orden: profe primero, luego quien habla/habló hace poco, luego por llegada.
  const lastSpoke = useRef(new Map<string, number>());
  const now = Date.now();
  tracks.forEach((t) => {
    if (t.participant.isSpeaking) lastSpoke.current.set(t.participant.identity, now);
  });
  const cams = tracks
    .filter((t) => t.source === Track.Source.Camera)
    .sort((a, b) => {
      const ha = isHost(a.participant) ? 1 : 0;
      const hb = isHost(b.participant) ? 1 : 0;
      if (ha !== hb) return hb - ha;
      return (lastSpoke.current.get(b.participant.identity) || 0) - (lastSpoke.current.get(a.participant.identity) || 0);
    });
  const screens = tracks.filter((t) => t.source === Track.Source.ScreenShare && isTrackReference(t));

  // Manos levantadas en orden de llegada (para numerarlas)
  const hands = cams
    .map((t) => ({ id: t.participant.identity, at: Number(t.participant.attributes?.hand || 0) }))
    .filter((h) => h.at > 0)
    .sort((a, b) => a.at - b.at);
  const handOrder = (id: string) => {
    const i = hands.findIndex((h) => h.id === id);
    return i >= 0 ? i + 1 : undefined;
  };

  // ¿Qué va en grande? Lo que yo fijé > lo que el profe fijó para todos > pantalla compartida.
  let focus: TrackReferenceOrPlaceholder | undefined;
  if (pinned) focus = [...screens, ...cams].find((t) => keyOf(t) === pinned);
  if (!focus && spotlight) focus = screens.find((t) => t.participant.identity === spotlight) || cams.find((t) => t.participant.identity === spotlight);
  if (!focus && screens.length) focus = screens[0];
  if (!focus && focusMode) focus = cams.find((t) => t.participant.isSpeaking) || cams.find((t) => isHost(t.participant)) || cams[0];

  const gridRef = useRef<HTMLDivElement>(null);
  const { w, h } = useSize(gridRef);
  const MAX_TILES = 16;
  const visible = cams.length > MAX_TILES ? cams.slice(0, MAX_TILES - 1) : cams;
  const hidden = cams.length - visible.length;
  const { tw, th } = bestGrid(visible.length + (hidden ? 1 : 0), w, h);

  if (focus) {
    const others = [...screens, ...cams].filter((t) => keyOf(t) !== keyOf(focus!));
    return (
      <div className="flex h-full w-full flex-col gap-2 md:flex-row">
        <div className="relative min-h-0 flex-1">
          <Tile
            trackRef={focus}
            lang={lang}
            variant="main"
            pinned={pinned === keyOf(focus)}
            onPin={() => setPinned(pinned === keyOf(focus!) ? null : keyOf(focus!))}
            handOrder={handOrder(focus.participant.identity)}
            effect={effect}
          />
        </div>
        {others.length > 0 && (
          <div className="flex shrink-0 gap-2 overflow-x-auto pb-1 md:w-[188px] md:flex-col md:overflow-y-auto md:overflow-x-hidden md:pb-0 md:pr-1">
            {others.map((t) => (
              <button
                key={keyOf(t)}
                type="button"
                onClick={() => setPinned(keyOf(t))}
                className="relative aspect-video h-[78px] shrink-0 md:h-auto md:w-full"
                title={tL(lang, "Ver en grande", "View large")}
              >
                <Tile trackRef={t} lang={lang} variant="strip" handOrder={handOrder(t.participant.identity)} effect={effect} />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={gridRef} className="h-full w-full overflow-hidden">
      {/* Mosaicos centrados con su proporción (como Meet/Teams), sin estirarse ni recortarse de más */}
      <div className="flex h-full w-full flex-wrap content-center items-center justify-center" style={{ gap: GAP }}>
        {tw > 0 &&
          visible.map((t) => (
            <div key={keyOf(t)} style={{ width: tw, height: th }}>
              <Tile trackRef={t} lang={lang} onPin={() => setPinned(keyOf(t))} handOrder={handOrder(t.participant.identity)} effect={effect} />
            </div>
          ))}
        {tw > 0 && hidden > 0 && (
          <div
            className="flex items-center justify-center rounded-[20px] bg-white/[0.04] text-lg font-semibold text-white/80 ring-1 ring-white/[0.06]"
            style={{ width: tw, height: th }}
          >
            +{hidden}
          </div>
        )}
      </div>
    </div>
  );
}
