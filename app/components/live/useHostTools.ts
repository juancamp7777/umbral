"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Room } from "livekit-client";
import { type Bus, isHost, uid } from "./bus";
import { liveApi } from "./api";

/**
 * 🎓 Herramientas del profe que se comparten con toda la sala por el canal de datos:
 * encuestas en vivo (traducidas), "fijar para todos" y cuenta regresiva de pausa.
 * Solo se aceptan si las manda alguien que el servidor marcó como profe.
 */

export type Poll = {
  id: string;
  q: string;
  opts: string[];
  lang: string;
  tr: Record<string, { q: string; opts: string[] }>;
  open: boolean;
  counts: number[];
  total: number;
  by: string;
};

export type BreakTimer = { endsAt: number; label: string } | null;

function sanitizePoll(p: any): Poll | null {
  if (!p || typeof p !== "object" || typeof p.id !== "string" || typeof p.q !== "string" || !Array.isArray(p.opts)) return null;
  const opts = p.opts.slice(0, 6).map((o: unknown) => String(o || "").slice(0, 120));
  const tr: Poll["tr"] = {};
  if (p.tr && typeof p.tr === "object") {
    for (const [k, v] of Object.entries<any>(p.tr)) {
      if (k.length <= 3 && v && typeof v.q === "string" && Array.isArray(v.opts) && v.opts.length === opts.length) {
        tr[k] = { q: v.q.slice(0, 300), opts: v.opts.map((o: unknown) => String(o || "").slice(0, 160)) };
      }
    }
  }
  const counts = opts.map((_: string, i: number) => Math.max(0, Number(p.counts?.[i]) || 0));
  return {
    id: p.id.slice(0, 60),
    q: p.q.slice(0, 300),
    opts,
    lang: String(p.lang || "es").slice(0, 2),
    tr,
    open: !!p.open,
    counts,
    total: counts.reduce((a: number, b: number) => a + b, 0),
    by: String(p.by || "").slice(0, 40),
  };
}

/** Pregunta y opciones en el idioma de quien lee. */
export function pollIn(p: Poll, listen: string): { q: string; opts: string[] } {
  if (p.lang === listen) return { q: p.q, opts: p.opts };
  return p.tr[listen] || { q: p.q, opts: p.opts };
}

export function useHostTools(o: { room: Room; bus: Bus; roomName: string; amHost: boolean; myName: string; speak: string }) {
  const { room, bus, roomName, amHost } = o;
  const [poll, setPoll] = useState<Poll | null>(null);
  const [myVote, setMyVote] = useState<number | null>(null);
  const [spotlight, setSpotlight] = useState<string | null>(null);
  const [timer, setTimer] = useState<BreakTimer>(null);
  const votes = useRef(new Map<string, number>());
  const pollRef = useRef<Poll | null>(null);
  pollRef.current = poll;
  const spotRef = useRef<string | null>(null);
  spotRef.current = spotlight;
  const timerRef = useRef<BreakTimer>(null);
  timerRef.current = timer;
  const broadcastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hostIds = useCallback(() => {
    const ids: string[] = [];
    room.remoteParticipants.forEach((p) => {
      if (isHost(p)) ids.push(p.identity);
    });
    return ids;
  }, [room]);

  // ---------- Recibir ----------
  useEffect(() => {
    return bus.subscribe((msg, from) => {
      if (!from) return;
      const fromHost = isHost(from);
      if (msg.t === "poll" && fromHost) {
        if (msg.poll === null) {
          pollRef.current = null;
          setPoll(null);
          setMyVote(null);
          return;
        }
        const p = sanitizePoll(msg.poll);
        if (!p) return;
        if (pollRef.current?.id !== p.id) setMyVote(null);
        pollRef.current = p;
        setPoll(p);
      } else if (msg.t === "vote" && amHost) {
        const p = pollRef.current;
        const opt = Math.floor(Number(msg.opt));
        if (!p || !p.open || msg.pid !== p.id || !(opt >= 0 && opt < p.opts.length)) return;
        votes.current.set(from.identity, opt);
        const counts = p.opts.map(() => 0);
        votes.current.forEach((v) => {
          if (v >= 0 && v < counts.length) counts[v]++;
        });
        const next = { ...p, counts, total: counts.reduce((a, b) => a + b, 0) };
        setPoll(next);
        pollRef.current = next;
        if (!broadcastTimer.current) {
          broadcastTimer.current = setTimeout(() => {
            broadcastTimer.current = null;
            if (pollRef.current) bus.publish({ t: "poll", poll: pollRef.current });
          }, 400);
        }
      } else if (msg.t === "spot" && fromHost) {
        setSpotlight(typeof msg.identity === "string" ? msg.identity.slice(0, 80) : null);
      } else if (msg.t === "timer" && fromHost) {
        const secs = Math.max(0, Math.min(3 * 3600, Number(msg.secs) || 0));
        setTimer(secs ? { endsAt: Date.now() + secs * 1000, label: String(msg.label || "").slice(0, 60) } : null);
      } else if (msg.t === "sync-req" && amHost) {
        // Alguien acaba de entrar: se le manda lo que está activo
        const to = [from.identity];
        if (pollRef.current) bus.publish({ t: "poll", poll: pollRef.current }, { to });
        if (spotRef.current) bus.publish({ t: "spot", identity: spotRef.current }, { to });
        const t = timerRef.current;
        if (t && t.endsAt > Date.now()) bus.publish({ t: "timer", secs: Math.round((t.endsAt - Date.now()) / 1000), label: t.label }, { to });
      }
    });
  }, [bus, amHost]);

  useEffect(() => () => {
    if (broadcastTimer.current) clearTimeout(broadcastTimer.current);
  }, []);

  // El temporizador se borra solo al llegar a cero
  useEffect(() => {
    if (!timer) return;
    const ms = timer.endsAt - Date.now();
    const t = setTimeout(() => setTimer(null), Math.max(0, ms) + 3000);
    return () => clearTimeout(t);
  }, [timer]);

  // ---------- Acciones del profe ----------
  const createPoll = useCallback(
    async (q: string, options: string[]) => {
      if (!amHost) return;
      const opts = options.map((x) => x.trim()).filter(Boolean).slice(0, 6);
      const question = q.trim().slice(0, 300);
      if (!question || opts.length < 2) return;
      votes.current.clear();
      const base: Poll = { id: uid(), q: question, opts, lang: o.speak, tr: {}, open: true, counts: opts.map(() => 0), total: 0, by: o.myName };
      setPoll(base);
      setMyVote(null);
      pollRef.current = base;
      bus.publish({ t: "poll", poll: base });
      // Traducción a los idiomas de la sala (una sola llamada)
      const langs = new Set<string>();
      room.remoteParticipants.forEach((p) => {
        const l = p.attributes?.lang;
        if (l && l !== o.speak) langs.add(l);
      });
      if (!langs.size) return;
      const text = [question, ...opts].join("\n");
      const res = await liveApi<{ translations: Record<string, string> }>("translate", { room: roomName, text, from: o.speak, to: Array.from(langs) });
      const tr: Poll["tr"] = {};
      for (const [l, t] of Object.entries(res.data?.translations || {})) {
        const parts = String(t).split("\n").map((x) => x.replace(/^\s*\d+[.)]\s*/, "").trim()).filter(Boolean);
        if (parts.length === opts.length + 1) tr[l] = { q: parts[0], opts: parts.slice(1) };
      }
      const cur = pollRef.current;
      if (!cur || cur.id !== base.id || !Object.keys(tr).length) return;
      const next = { ...cur, tr };
      setPoll(next);
      pollRef.current = next;
      bus.publish({ t: "poll", poll: next });
    },
    [amHost, bus, o.myName, o.speak, room, roomName],
  );

  const closePoll = useCallback(() => {
    const p = pollRef.current;
    if (!amHost || !p) return;
    const next = { ...p, open: false };
    setPoll(next);
    pollRef.current = next;
    bus.publish({ t: "poll", poll: next });
  }, [amHost, bus]);

  const clearPoll = useCallback(() => {
    if (!amHost) return;
    setPoll(null);
    pollRef.current = null;
    votes.current.clear();
    bus.publish({ t: "poll", poll: null });
  }, [amHost, bus]);

  const vote = useCallback(
    (opt: number) => {
      const p = pollRef.current;
      if (!p || !p.open) return;
      setMyVote(opt);
      if (amHost) {
        // El profe también puede votar: se cuenta en su propio equipo.
        votes.current.set(room.localParticipant.identity, opt);
        const counts = p.opts.map(() => 0);
        votes.current.forEach((v) => counts[v]++);
        const next = { ...p, counts, total: counts.reduce((a, b) => a + b, 0) };
        setPoll(next);
        pollRef.current = next;
        bus.publish({ t: "poll", poll: next });
      } else {
        const to = hostIds();
        if (to.length) bus.publish({ t: "vote", pid: p.id, opt }, { to });
      }
    },
    [amHost, bus, hostIds, room],
  );

  const spotlightFor = useCallback(
    (identity: string | null) => {
      if (!amHost) return;
      setSpotlight(identity);
      bus.publish({ t: "spot", identity });
    },
    [amHost, bus],
  );

  const startTimer = useCallback(
    (minutes: number, label: string) => {
      if (!amHost) return;
      const secs = Math.round(minutes * 60);
      setTimer(secs ? { endsAt: Date.now() + secs * 1000, label } : null);
      bus.publish({ t: "timer", secs, label });
    },
    [amHost, bus],
  );

  return { poll, myVote, vote, createPoll, closePoll, clearPoll, spotlight, spotlightFor, timer, startTimer };
}
