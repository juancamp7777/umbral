"use client";
import { useEffect, useMemo, useRef } from "react";
import { RoomEvent, type Participant, type RemoteParticipant, type Room } from "livekit-client";

/**
 * 📡 Canal de datos de la sala (subtítulos, chat en vivo, reacciones, encuestas...).
 * Todo viaja por LiveKit con la identidad REAL de quien lo manda (no se puede falsificar).
 */
export const BUS_TOPIC = "umbral-live";
const MAX_BYTES = 14_000; // LiveKit recomienda paquetes "reliable" de menos de ~15 KB

export type BusMsg = { t: string; [k: string]: any };
export type BusHandler = (msg: BusMsg, from: RemoteParticipant | undefined) => void;
export type Bus = {
  publish: (msg: BusMsg, opts?: { reliable?: boolean; to?: string[] }) => Promise<void>;
  subscribe: (h: BusHandler) => () => void;
};

// Fuentes de LiveKit (enum del protocolo): 3 = compartir pantalla. Solo el profe la puede publicar.
const SOURCE_SCREEN_SHARE = 3;

/** ¿Es profe/anfitrión? Lo decide el servidor (permisos y atributos que el navegador no puede cambiar). */
export function isHost(p?: Participant | null): boolean {
  if (!p) return false;
  const sources = p.permissions?.canPublishSources as unknown as number[] | undefined;
  if (Array.isArray(sources) && sources.includes(SOURCE_SCREEN_SHARE)) return true;
  return p.attributes?.role === "host";
}

function encode(msg: BusMsg): Uint8Array {
  const enc = new TextEncoder();
  let data = enc.encode(JSON.stringify(msg));
  if (data.byteLength > MAX_BYTES && msg.tr && typeof msg.tr === "object") {
    // Demasiado grande (muchos idiomas): se recortan traducciones hasta que quepa.
    const tr = { ...msg.tr };
    for (const k of Object.keys(tr)) {
      delete tr[k];
      data = enc.encode(JSON.stringify({ ...msg, tr }));
      if (data.byteLength <= MAX_BYTES) break;
    }
  }
  return data;
}

export function useBus(room: Room): Bus {
  const handlers = useRef(new Set<BusHandler>());

  useEffect(() => {
    const dec = new TextDecoder();
    const onData = (payload: Uint8Array, participant?: RemoteParticipant, _kind?: unknown, topic?: string) => {
      if (topic !== BUS_TOPIC) return;
      let msg: BusMsg;
      try {
        msg = JSON.parse(dec.decode(payload));
      } catch {
        return;
      }
      if (!msg || typeof msg.t !== "string") return;
      handlers.current.forEach((h) => {
        try {
          h(msg, participant);
        } catch (e) {
          console.warn("[sala] mensaje no procesado", e);
        }
      });
    };
    room.on(RoomEvent.DataReceived, onData);
    return () => {
      room.off(RoomEvent.DataReceived, onData);
    };
  }, [room]);

  return useMemo<Bus>(
    () => ({
      publish: async (msg, opts = {}) => {
        if (room.state !== "connected") return;
        const data = encode(msg);
        if (data.byteLength > MAX_BYTES) return;
        try {
          await room.localParticipant.publishData(data, {
            reliable: opts.reliable !== false,
            topic: BUS_TOPIC,
            destinationIdentities: opts.to && opts.to.length ? opts.to : undefined,
          });
        } catch {
          // Sin conexión por un momento: el mensaje se pierde (LiveKit reconecta solo).
        }
      },
      subscribe: (h) => {
        handlers.current.add(h);
        return () => {
          handlers.current.delete(h);
        };
      },
    }),
    [room],
  );
}

export function uid(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}
