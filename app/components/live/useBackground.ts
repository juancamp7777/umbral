"use client";
import { useEffect, useRef, useState } from "react";
import { RoomEvent, Track, type LocalTrackPublication, type LocalVideoTrack, type Room } from "livekit-client";
import { umbralPreviewBg } from "./bgImage";

/**
 * 🌫️ Fondo de la cámara: desenfocado (suave/fuerte) o el fondo de Umbral.
 * Se carga solo cuando alguien lo prende (la IA de recorte pesa varios MB).
 */
export type BgMode = "none" | "blur" | "blur-strong" | "umbral";

export function useBackground(room: Room, mode: BgMode) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [error, setError] = useState(false);
  const processorRef = useRef<any>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    let cancelled = false;
    const apply = async () => {
      const pub = room.localParticipant.getTrackPublication(Track.Source.Camera) as LocalTrackPublication | undefined;
      const track = pub?.track as LocalVideoTrack | undefined;
      const want = modeRef.current;
      if (!track) return;
      try {
        if (want === "none") {
          if (track.getProcessor()) await track.stopProcessor();
          return;
        }
        const mod = await import("@livekit/track-processors");
        if (cancelled) return;
        if (!mod.supportsBackgroundProcessors()) {
          setSupported(false);
          return;
        }
        setSupported(true);
        const opts =
          want === "umbral"
            ? ({ mode: "virtual-background", imagePath: umbralPreviewBg() } as const)
            : ({ mode: "background-blur", blurRadius: want === "blur-strong" ? 22 : 10 } as const);
        const current = track.getProcessor() as any;
        if (current && current === processorRef.current && typeof current.switchTo === "function") {
          await current.switchTo(opts);
        } else {
          const processor = mod.BackgroundProcessor(opts, "umbral-bg");
          processorRef.current = processor;
          await track.setProcessor(processor as any);
        }
        setError(false);
      } catch (e) {
        console.warn("[sala] fondo de cámara", e);
        setError(true);
      }
    };
    apply();
    const onPublished = (pub: LocalTrackPublication) => {
      if (pub.source === Track.Source.Camera) {
        processorRef.current = null;
        apply();
      }
    };
    room.on(RoomEvent.LocalTrackPublished, onPublished);
    return () => {
      cancelled = true;
      room.off(RoomEvent.LocalTrackPublished, onPublished);
    };
  }, [room, mode]);

  return { supported, error };
}
