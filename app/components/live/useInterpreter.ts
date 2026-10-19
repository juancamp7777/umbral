"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { RoomEvent, type RemoteParticipant, type Room } from "livekit-client";
import type { CaptionLine } from "./useCaptions";
import { liveLang } from "./langs";

/**
 * 🎧 Intérprete con voz: lee en voz alta, en MI idioma, lo que dicen los demás en otro idioma,
 * y les baja el volumen original (como un intérprete simultáneo en una conferencia).
 * Usa las voces del propio equipo (sin costo y sin demora); elige la más natural disponible.
 */

const ORIGINAL_VOLUME_WHILE_INTERPRETING = 0.25;

function scoreVoice(v: SpeechSynthesisVoice, code: string): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.replace("_", "-");
  const prefs = liveLang(code).voice;
  let s = 0;
  const pi = prefs.findIndex((p) => lang.toLowerCase() === p.toLowerCase());
  if (pi >= 0) s += 6 - Math.min(pi, 5);
  if (/natural|neural|online/.test(name)) s += 8; // voces "naturales" de Edge/Windows
  if (/premium|enhanced|siri/.test(name)) s += 6; // voces mejoradas de Apple
  if (/google/.test(name)) s += 5; // voces de Chrome
  if (!v.localService) s += 1;
  if (/compact|espeak/.test(name)) s -= 6;
  return s;
}

export function pickVoice(code: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  const base = code.slice(0, 2).toLowerCase();
  const alt = base === "zh" ? ["zh", "cmn", "yue"] : [base];
  const list = voices.filter((v) => alt.some((a) => v.lang.toLowerCase().replace("_", "-").startsWith(a)));
  if (!list.length) return null;
  return list.sort((a, b) => scoreVoice(b, code) - scoreVoice(a, code))[0];
}

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

type Item = { text: string; who: string; name: string };

export function useInterpreter(o: {
  room: Room;
  enabled: boolean;
  listen: string;
  ttsUntilRef: React.MutableRefObject<number>;
}) {
  const { room, enabled, listen, ttsUntilRef } = o;
  const [speaking, setSpeaking] = useState<string | null>(null); // nombre de quien se está interpretando
  const queue = useRef<Item[]>([]);
  const busy = useRef(false);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const listenRef = useRef(listen);
  listenRef.current = listen;
  const [voicesReady, setVoicesReady] = useState(0);

  useEffect(() => {
    if (!ttsSupported()) return;
    const onVoices = () => setVoicesReady((v) => v + 1);
    window.speechSynthesis.addEventListener?.("voiceschanged", onVoices);
    window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.removeEventListener?.("voiceschanged", onVoices);
  }, []);

  const next = useCallback(() => {
    if (!ttsSupported() || busy.current) return;
    const item = queue.current.shift();
    if (!item) {
      setSpeaking(null);
      return;
    }
    busy.current = true;
    const u = new SpeechSynthesisUtterance(item.text);
    const voice = pickVoice(listenRef.current);
    if (voice) u.voice = voice;
    u.lang = voice?.lang || liveLang(listenRef.current).speech;
    // Si se acumulan frases, se habla un poco más rápido para no quedarse atrás.
    u.rate = queue.current.length >= 2 ? 1.25 : queue.current.length === 1 ? 1.15 : 1.05;
    u.pitch = 1;
    u.volume = 1;
    const estimate = Math.max(1_500, (item.text.length / 14) * 1000 / u.rate);
    ttsUntilRef.current = Date.now() + estimate;
    setSpeaking(item.name);
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      busy.current = false;
      ttsUntilRef.current = Date.now();
      next();
    };
    u.onend = finish;
    u.onerror = finish;
    // Seguro por si el navegador no avisa el final (pasa en algunos Chrome).
    setTimeout(finish, estimate * 2.2 + 3_000);
    try {
      window.speechSynthesis.speak(u);
    } catch {
      finish();
    }
  }, [ttsUntilRef]);

  /** Llega una frase traducida de otra persona. */
  const onFinal = useCallback(
    (line: CaptionLine) => {
      if (!enabledRef.current || line.self) return;
      const target = listenRef.current;
      if (line.lang === target) return;
      const text = line.tr?.[target];
      if (!text) return;
      queue.current.push({ text, who: line.who, name: line.name });
      // Nunca más de 3 frases esperando: si se atrasa, se salta lo más viejo.
      if (queue.current.length > 3) queue.current.splice(0, queue.current.length - 3);
      next();
    },
    [next],
  );

  /** Prender la voz (debe llamarse desde un clic: Safari/iOS solo permiten hablar después de un toque). */
  const unlock = useCallback(() => {
    if (!ttsSupported()) return;
    try {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      window.speechSynthesis.speak(u);
    } catch {
      /* nada */
    }
  }, []);

  // Apagar: se calla y se vacía la cola
  useEffect(() => {
    if (enabled || !ttsSupported()) return;
    queue.current = [];
    busy.current = false;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* nada */
    }
    ttsUntilRef.current = 0;
    setSpeaking(null);
  }, [enabled, ttsUntilRef]);

  // Volumen original: con la voz prendida, quien habla otro idioma se oye bajito de fondo.
  useEffect(() => {
    const apply = () => {
      room.remoteParticipants.forEach((p: RemoteParticipant) => {
        const otherLang = (p.attributes?.speak || p.attributes?.lang || listen) !== listen;
        try {
          p.setVolume(enabled && otherLang ? ORIGINAL_VOLUME_WHILE_INTERPRETING : 1);
        } catch {
          /* aún sin audio */
        }
      });
    };
    apply();
    room.on(RoomEvent.ParticipantConnected, apply);
    room.on(RoomEvent.ParticipantAttributesChanged, apply);
    room.on(RoomEvent.TrackSubscribed, apply);
    return () => {
      room.off(RoomEvent.ParticipantConnected, apply);
      room.off(RoomEvent.ParticipantAttributesChanged, apply);
      room.off(RoomEvent.TrackSubscribed, apply);
    };
  }, [room, enabled, listen]);

  // Al salir de la sala, silencio
  useEffect(() => () => {
    try {
      if (ttsSupported()) window.speechSynthesis.cancel();
    } catch {
      /* nada */
    }
  }, []);

  return { onFinal, unlock, speaking, supported: ttsSupported(), hasVoice: voicesReady >= 0 && !!pickVoice(listen) };
}
