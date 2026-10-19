"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ParticipantEvent, RoomEvent, type Participant, type Room } from "livekit-client";
import { type Bus, type BusMsg, isHost, uid } from "./bus";
import { liveApi } from "./api";
import { speechCode } from "./langs";

/**
 * 🗣️ Subtítulos en vivo con traducción.
 * Cada persona transcribe SU propia voz en su navegador (reconocimiento de voz del navegador),
 * manda la frase a la sala al instante y, apenas la IA la traduce a los idiomas que hay en la
 * sala, manda la traducción. Quien escucha ve la frase en SU idioma.
 */

export type CaptionLine = {
  id: string; // `${identidad}:${frase}`
  who: string;
  name: string;
  lang: string;
  text: string;
  tr: Record<string, string>;
  fin: boolean;
  at: number;
  self?: boolean;
};

export type CaptionStatus = "idle" | "listening" | "off" | "unsupported" | "blocked";

const TRANSCRIPT_TOPIC = "umbral-transcript";
const SHOW_MS = 8_000;
const MAX_TRANSCRIPT = 2_000;

/** Texto de una línea en el idioma de quien la lee (y el original, si es otro idioma). */
export function captionIn(line: Pick<CaptionLine, "lang" | "text" | "tr">, listen: string): { main: string; original: string | null; translated: boolean } {
  if (line.lang === listen) return { main: line.text, original: null, translated: false };
  const t = line.tr?.[listen];
  if (t) return { main: t, original: line.text, translated: true };
  return { main: line.text, original: null, translated: false };
}

function clean(s: unknown, max = 1200): string {
  return String(s || "").replace(/\s+/g, " ").trim().slice(0, max);
}

type Opts = {
  room: Room;
  bus: Bus;
  roomName: string;
  me: { identity: string; name: string; host: boolean };
  speak: string;
  /** Idioma en que YO leo. Si no es el que hablo, también me traduzco (así un profe prueba solo). */
  listen?: string;
  generate: boolean;
  micOn: boolean;
  recordingId: string | null;
  /** Hasta cuándo (ms) está sonando la voz traducida en ESTE equipo: lo que se oiga ahí no es mío. */
  ttsUntilRef: React.MutableRefObject<number>;
  onFinal?: (line: CaptionLine) => void;
  simulated?: boolean;
};

export function useCaptions(o: Opts) {
  const { room, bus, roomName, me, speak, generate, micOn, recordingId, ttsUntilRef } = o;
  const [lines, setLines] = useState<CaptionLine[]>([]);
  const transcriptRef = useRef<CaptionLine[]>([]);
  const [transcriptVersion, setTranscriptVersion] = useState(0);
  const [status, setStatus] = useState<CaptionStatus>("idle");

  const onFinalRef = useRef(o.onFinal);
  onFinalRef.current = o.onFinal;
  const recordingRef = useRef(recordingId);
  recordingRef.current = recordingId;
  const speakRef = useRef(speak);
  speakRef.current = speak;
  const listenRef = useRef(o.listen);
  listenRef.current = o.listen;
  const meRef = useRef(me);
  meRef.current = me;

  // ---------- Pantalla y transcripción ----------
  const upsert = useCallback((line: CaptionLine) => {
    setLines((prev) => {
      const old = prev.find((l) => l.id === line.id);
      const merged: CaptionLine = old ? { ...old, ...line, tr: { ...old.tr, ...line.tr } } : line;
      return [...prev.filter((l) => l.id !== line.id), merged].sort((a, b) => a.at - b.at).slice(-3);
    });
    if (line.fin && line.text) {
      const list = transcriptRef.current;
      const i = list.findIndex((l) => l.id === line.id);
      if (i >= 0) list[i] = { ...list[i], ...line, tr: { ...list[i].tr, ...line.tr } };
      else {
        list.push(line);
        if (list.length > MAX_TRANSCRIPT) list.splice(0, list.length - MAX_TRANSCRIPT);
      }
      setTranscriptVersion((v) => v + 1);
    }
  }, []);

  const drop = useCallback((id: string) => setLines((prev) => prev.filter((l) => l.id !== id)), []);

  // Las líneas viejas se van solas
  useEffect(() => {
    const t = setInterval(() => {
      const now = Date.now();
      setLines((prev) => (prev.some((l) => now - l.at > SHOW_MS) ? prev.filter((l) => now - l.at <= SHOW_MS) : prev));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // ---------- Recibir frases de los demás ----------
  useEffect(() => {
    return bus.subscribe((msg: BusMsg, from) => {
      if (msg.t !== "cap" || !from) return;
      const id = `${from.identity}:${String(msg.id || "").slice(0, 60)}`;
      if (msg.drop) return drop(id);
      const text = clean(msg.text);
      if (!text) return;
      const tr: Record<string, string> = {};
      if (msg.tr && typeof msg.tr === "object") {
        for (const [k, v] of Object.entries(msg.tr)) if (typeof v === "string" && k.length <= 3) tr[k] = clean(v);
      }
      const line: CaptionLine = {
        id,
        who: from.identity,
        name: from.name || "Invitado",
        lang: String(msg.lang || "es").slice(0, 2),
        text,
        tr,
        fin: !!msg.fin,
        at: Date.now(),
      };
      upsert(line);
      if (line.fin && Object.keys(tr).length) onFinalRef.current?.(line);
    });
  }, [bus, upsert, drop]);

  // ---------- ¿Hablo yo o se está oyendo a otro por mis parlantes? ----------
  const localSpokeAt = useRef(0);
  const remoteSpokeAt = useRef(0);
  useEffect(() => {
    const lp = room.localParticipant;
    const onLocal = (speaking: boolean) => {
      if (speaking) localSpokeAt.current = Date.now();
    };
    const onSpeakers = (speakers: Participant[]) => {
      const now = Date.now();
      for (const p of speakers) {
        if (p.identity === lp.identity) localSpokeAt.current = now;
        else remoteSpokeAt.current = now;
      }
    };
    lp.on(ParticipantEvent.IsSpeakingChanged, onLocal);
    room.on(RoomEvent.ActiveSpeakersChanged, onSpeakers);
    return () => {
      lp.off(ParticipantEvent.IsSpeakingChanged, onLocal);
      room.off(RoomEvent.ActiveSpeakersChanged, onSpeakers);
    };
  }, [room]);

  const looksLikeEcho = useCallback(() => {
    const now = Date.now();
    if (now < ttsUntilRef.current + 700) return true; // la voz traducida de este equipo
    if (room.localParticipant.isSpeaking) return false;
    const iSpoke = now - localSpokeAt.current < 2_500;
    const othersSpoke = now - remoteSpokeAt.current < 2_500;
    return othersSpoke && !iSpoke;
  }, [room, ttsUntilRef]);

  // ---------- Mandar mis frases ----------
  const targetsFor = useCallback(
    (from: string) => {
      const set = new Set<string>();
      room.remoteParticipants.forEach((p) => {
        const l = p.attributes?.lang;
        if (l && l !== from) set.add(l);
      });
      // Vista previa: me leo en mi idioma de escucha (sirve para probar la traducción sin nadie más).
      const mine = listenRef.current;
      if (mine && mine !== from) set.add(mine);
      return Array.from(set);
    },
    [room],
  );

  const lastFinal = useRef({ text: "", at: 0 });
  const emitFinal = useCallback(
    async (phraseId: string, raw: string) => {
      const text = clean(raw, 600);
      const self = meRef.current;
      const lineId = `${self.identity}:${phraseId}`;
      if (!text) return;
      if (looksLikeEcho()) {
        drop(lineId);
        bus.publish({ t: "cap", id: phraseId, drop: true });
        return;
      }
      const now = Date.now();
      if (text === lastFinal.current.text && now - lastFinal.current.at < 4_000) return; // repetido (Android)
      lastFinal.current = { text, at: now };

      const from = speakRef.current;
      upsert({ id: lineId, who: self.identity, name: self.name, lang: from, text, tr: {}, fin: true, at: now, self: true });
      bus.publish({ t: "cap", id: phraseId, text, lang: from, fin: true });

      const targets = targetsFor(from);
      const rec = recordingRef.current;
      if (!targets.length && !rec) return;
      const res = await liveApi<{ translations: Record<string, string> }>("translate", {
        room: roomName,
        text,
        from,
        to: targets,
        recordingId: rec || undefined,
      });
      const all = res.ok && res.data?.translations ? res.data.translations : {};
      const tr: Record<string, string> = {};
      for (const l of targets) if (all[l]) tr[l] = all[l];
      if (Object.keys(all).length) upsert({ id: lineId, who: self.identity, name: self.name, lang: from, text, tr: all, fin: true, at: Date.now(), self: true });
      if (Object.keys(tr).length) bus.publish({ t: "cap", id: phraseId, text, lang: from, fin: true, tr });
    },
    [bus, drop, looksLikeEcho, roomName, targetsFor, upsert],
  );

  const supported = useMemo(() => {
    if (typeof window === "undefined") return false;
    return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }, []);

  const want = generate && micOn && supported && !o.simulated;

  useEffect(() => {
    if (!generate) return setStatus("off");
    if (!supported) return setStatus("unsupported");
    if (!micOn) return setStatus("idle");
  }, [generate, supported, micOn]);

  useEffect(() => {
    if (!want) return;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    let active = true;
    let blocked = false;
    let restartTimer: ReturnType<typeof setTimeout> | null = null;
    let fastEnds = 0;
    let startedAt = 0;
    let lastInterimSent = 0;
    let interimTimer: ReturnType<typeof setTimeout> | null = null;
    const phrase = { id: uid(), committedWords: 0, lastCommitAt: Date.now(), shown: "" };

    const rec = new SR();
    rec.lang = speechCode(speak);
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    const sendInterim = (text: string) => {
      const self = meRef.current;
      phrase.shown = text;
      upsert({ id: `${self.identity}:${phrase.id}`, who: self.identity, name: self.name, lang: speakRef.current, text, tr: {}, fin: false, at: Date.now(), self: true });
      const go = () => {
        lastInterimSent = Date.now();
        interimTimer = null;
        if (!looksLikeEcho()) bus.publish({ t: "cap", id: phrase.id, text: phrase.shown, lang: speakRef.current, fin: false }, { reliable: false });
      };
      const wait = 300 - (Date.now() - lastInterimSent);
      if (wait <= 0) go();
      else if (!interimTimer) interimTimer = setTimeout(go, wait);
    };

    const words = (s: string) => clean(s).split(" ").filter(Boolean);

    const commitFinal = (raw: string) => {
      const rest = words(raw).slice(phrase.committedWords).join(" ");
      const id = phrase.id;
      phrase.id = uid();
      phrase.committedWords = 0;
      phrase.lastCommitAt = Date.now();
      phrase.shown = "";
      if (interimTimer) {
        clearTimeout(interimTimer);
        interimTimer = null;
      }
      if (rest) emitFinal(id, rest);
      else {
        drop(`${meRef.current.identity}:${id}`);
        bus.publish({ t: "cap", id, drop: true });
      }
    };

    const handleInterim = (raw: string) => {
      const all = words(raw);
      let pending = all.slice(phrase.committedWords);
      // Monólogo largo sin pausas: se manda por tramos (cada ~5 s) para no esperar a que termine.
      if (pending.length >= 28 && Date.now() - phrase.lastCommitAt > 5_000) {
        let cut = pending.length - 4;
        for (let i = cut; i > 10; i--) {
          if (/[.,;:!?…]$/.test(pending[i - 1])) {
            cut = i;
            break;
          }
        }
        const chunk = pending.slice(0, cut).join(" ");
        const id = phrase.id;
        phrase.id = uid();
        phrase.committedWords += cut;
        phrase.lastCommitAt = Date.now();
        emitFinal(id, chunk);
        pending = all.slice(phrase.committedWords);
      }
      if (pending.length) sendInterim(pending.join(" "));
    };

    rec.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        const t = r?.[0]?.transcript || "";
        if (r.isFinal) commitFinal(t);
        else interim += t;
      }
      if (interim.trim()) handleInterim(interim);
    };
    let captureErrors = 0;
    rec.onerror = (e: any) => {
      if (e?.error === "not-allowed" || e?.error === "service-not-allowed" || e?.error === "language-not-supported") {
        blocked = true;
        setStatus(e?.error === "language-not-supported" ? "unsupported" : "blocked");
      } else if (e?.error === "audio-capture" && ++captureErrors >= 3) {
        // Algunos celulares no dejan usar el micrófono para la sala y el reconocimiento a la vez.
        blocked = true;
        setStatus("unsupported");
      }
    };
    rec.onstart = () => {
      startedAt = Date.now();
      setStatus("listening");
    };
    rec.onaudiostart = () => {
      captureErrors = 0;
    };
    rec.onend = () => {
      if (!active || blocked) return;
      // Chrome corta el reconocimiento cada tanto (silencio o red): se vuelve a prender solo.
      fastEnds = Date.now() - startedAt < 1_500 ? fastEnds + 1 : 0;
      const delay = Math.min(5_000, 150 * 2 ** Math.min(fastEnds, 5));
      restartTimer = setTimeout(() => {
        if (!active) return;
        try {
          rec.lang = speechCode(speakRef.current);
          rec.start();
        } catch {
          /* ya estaba prendido */
        }
      }, delay);
    };

    try {
      rec.start();
    } catch {
      setStatus("blocked");
    }

    return () => {
      active = false;
      if (restartTimer) clearTimeout(restartTimer);
      if (interimTimer) clearTimeout(interimTimer);
      rec.onend = null;
      rec.onresult = null;
      try {
        rec.abort();
      } catch {
        /* nada */
      }
      if (phrase.shown) {
        drop(`${meRef.current.identity}:${phrase.id}`);
        bus.publish({ t: "cap", id: phrase.id, drop: true });
      }
    };
  }, [want, speak, bus, emitFinal, upsert, drop, looksLikeEcho]);

  // ---------- Transcripción para quien llega tarde (la manda el profe) ----------
  useEffect(() => {
    const onReq = bus.subscribe((msg, from) => {
      if (msg.t !== "sync-req" || !from || !meRef.current.host) return;
      const items = transcriptRef.current.slice(-400).map((l) => ({ i: l.id, w: l.who, n: l.name, l: l.lang, x: l.text, r: l.tr, a: l.at }));
      if (!items.length) return;
      room.localParticipant
        .sendText(JSON.stringify(items), { topic: TRANSCRIPT_TOPIC, destinationIdentities: [from.identity] })
        .catch(() => {});
    });
    let registered = false;
    try {
      room.registerTextStreamHandler(TRANSCRIPT_TOPIC, async (reader, info) => {
        const sender = room.remoteParticipants.get(info.identity);
        if (!sender || !isHost(sender)) return;
        try {
          const raw = await reader.readAll();
          const items = JSON.parse(raw);
          if (!Array.isArray(items)) return;
          const have = new Set(transcriptRef.current.map((l) => l.id));
          const incoming: CaptionLine[] = items
            .filter((it: any) => it && typeof it.i === "string" && !have.has(it.i) && typeof it.x === "string")
            .map((it: any) => ({
              id: it.i.slice(0, 120),
              who: String(it.w || ""),
              name: clean(it.n, 40) || "Invitado",
              lang: String(it.l || "es").slice(0, 2),
              text: clean(it.x),
              tr: it.r && typeof it.r === "object" ? it.r : {},
              fin: true,
              at: Number(it.a) || 0,
            }));
          if (!incoming.length) return;
          transcriptRef.current = [...incoming, ...transcriptRef.current].sort((a, b) => a.at - b.at).slice(-MAX_TRANSCRIPT);
          setTranscriptVersion((v) => v + 1);
        } catch {
          /* paquete dañado */
        }
      });
      registered = true;
    } catch {
      /* ya registrado (modo estricto de React) */
    }
    return () => {
      onReq();
      if (registered) {
        try {
          room.unregisterTextStreamHandler(TRANSCRIPT_TOPIC);
        } catch {
          /* nada */
        }
      }
    };
  }, [bus, room]);

  // Al entrar, se le pide al profe lo que se ha dicho antes (si yo no soy el profe).
  useEffect(() => {
    if (me.host) return;
    const t = setTimeout(() => bus.publish({ t: "sync-req" }), 1_800);
    return () => clearTimeout(t);
  }, [bus, me.host]);

  return {
    lines,
    status,
    supported,
    transcript: transcriptRef,
    transcriptVersion,
    /** Para pruebas y para el profe: agrega una frase como si la hubiera dicho yo. */
    simulateSpeech: emitFinal,
  };
}
