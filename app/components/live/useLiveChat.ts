"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Room } from "livekit-client";
import { supabase } from "@/lib/supabaseClient";
import { type Bus, uid } from "./bus";
import { liveApi } from "./api";

/**
 * 💬 Chat de la sala: llega al instante por LiveKit, queda guardado (con el nombre real) y se
 * traduce solo a los idiomas de la sala. También se pueden pasar archivos e imágenes en vivo
 * (viajan directo por la sala, no se guardan: los reciben quienes están conectados).
 */

export type ChatItem = {
  key: string;
  id?: string;
  who: string;
  name: string;
  text: string;
  lang: string;
  tr: Record<string, string>;
  at: number;
  kind: "chat" | "file";
  self?: boolean;
  status?: "sending" | "failed";
  file?: { name: string; size: number; mime: string; url: string | null; progress?: number };
};

const FILES_TOPIC = "umbral-files";
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const INLINE_IMAGES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

export function isInlineImage(mime: string) {
  return INLINE_IMAGES.includes(mime);
}

function clean(s: unknown, max = 1000) {
  return String(s || "").trim().slice(0, max);
}

export function useLiveChat(o: {
  room: Room;
  bus: Bus;
  roomName: string;
  me: { identity: string; name: string };
  speak: string;
  recordingId: string | null;
  onIncoming?: (item: ChatItem) => void;
}) {
  const { room, bus, roomName } = o;
  const [items, setItems] = useState<ChatItem[]>([]);
  const meRef = useRef(o.me);
  meRef.current = o.me;
  const speakRef = useRef(o.speak);
  speakRef.current = o.speak;
  const recRef = useRef(o.recordingId);
  recRef.current = o.recordingId;
  const onIncomingRef = useRef(o.onIncoming);
  onIncomingRef.current = o.onIncoming;
  const urls = useRef<string[]>([]);

  const upsert = useCallback((key: string, patch: Partial<ChatItem>, create?: ChatItem) => {
    setItems((prev) => {
      const i = prev.findIndex((m) => m.key === key || (!!patch.id && m.id === patch.id));
      if (i < 0) return create ? [...prev, create].slice(-300) : prev;
      const next = prev.slice();
      next[i] = { ...next[i], ...patch, tr: { ...next[i].tr, ...(patch.tr || {}) } };
      return next;
    });
  }, []);

  // Historial (últimos 60 mensajes guardados)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("bunker_messages")
        .select("id, created_at, content, sender_id, sender_name, lang, translations, kind")
        .eq("room_id", roomName)
        .eq("kind", "chat")
        .order("created_at", { ascending: false })
        .limit(60);
      if (cancelled || !data) return;
      const history: ChatItem[] = data
        .reverse()
        .filter((m: any) => typeof m.content === "string" && m.content.trim())
        .map((m: any) => ({
          key: m.id,
          id: m.id,
          who: String(m.sender_id || ""),
          name: m.sender_name || "Invitado",
          text: m.content,
          lang: m.lang || "es",
          tr: m.translations || {},
          at: Date.parse(m.created_at) || 0,
          kind: "chat",
          self: m.sender_id === meRef.current.identity,
        }));
      setItems((prev) => {
        const ids = new Set(prev.map((m) => m.id).filter(Boolean));
        return [...history.filter((h) => !ids.has(h.id)), ...prev];
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [roomName]);

  // En vivo
  useEffect(() => {
    return bus.subscribe((msg, from) => {
      if (!from) return;
      if (msg.t === "chat") {
        const text = clean(msg.text);
        if (!text) return;
        const key = `${from.identity}:${String(msg.cid || uid()).slice(0, 60)}`;
        const item: ChatItem = {
          key, who: from.identity, name: from.name || "Invitado", text, lang: String(msg.lang || "es").slice(0, 2),
          tr: {}, at: Date.now(), kind: "chat",
        };
        upsert(key, {}, item);
        onIncomingRef.current?.(item);
      } else if (msg.t === "chat-tr") {
        const key = `${from.identity}:${String(msg.cid || "").slice(0, 60)}`;
        const tr: Record<string, string> = {};
        if (msg.tr && typeof msg.tr === "object") for (const [k, v] of Object.entries(msg.tr)) if (typeof v === "string" && k.length <= 3) tr[k] = clean(v, 1200);
        upsert(key, { id: typeof msg.id === "string" ? msg.id : undefined, tr });
      } else if (msg.t === "chat-del") {
        const key = `${from.identity}:${String(msg.cid || "").slice(0, 60)}`;
        setItems((prev) => prev.filter((m) => m.key !== key));
      }
    });
  }, [bus, upsert]);

  // Archivos que llegan
  useEffect(() => {
    let registered = false;
    try {
      room.registerByteStreamHandler(FILES_TOPIC, async (reader, info) => {
        const sender = room.remoteParticipants.get(info.identity);
        const meta = reader.info;
        if (!sender || (meta.size || 0) > MAX_FILE_BYTES) return;
        const key = `${info.identity}:file:${meta.id}`;
        const base: ChatItem = {
          key, who: info.identity, name: sender.name || "Invitado", text: "", lang: "", tr: {}, at: Date.now(), kind: "file",
          file: { name: String(meta.name || "archivo").slice(0, 120), size: meta.size || 0, mime: meta.mimeType || "application/octet-stream", url: null, progress: 0 },
        };
        upsert(key, {}, base);
        onIncomingRef.current?.(base);
        reader.onProgress = (p) => {
          if (typeof p === "number") upsert(key, { file: { ...base.file!, progress: p } });
        };
        try {
          const chunks = await reader.readAll();
          const blob = new Blob(chunks as BlobPart[], { type: base.file!.mime });
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          upsert(key, { file: { ...base.file!, size: blob.size, url, progress: 1 } });
        } catch {
          setItems((prev) => prev.filter((m) => m.key !== key));
        }
      });
      registered = true;
    } catch {
      /* ya registrado */
    }
    return () => {
      if (registered) {
        try {
          room.unregisterByteStreamHandler(FILES_TOPIC);
        } catch {
          /* nada */
        }
      }
    };
  }, [room, upsert]);

  useEffect(() => () => {
    urls.current.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const lastSent = useRef(0);
  const send = useCallback(
    async (raw: string) => {
      const text = clean(raw);
      if (!text) return false;
      if (Date.now() - lastSent.current < 600) return false;
      lastSent.current = Date.now();
      const me = meRef.current;
      const cid = uid();
      const key = `${me.identity}:${cid}`;
      const lang = speakRef.current;
      upsert(key, {}, { key, who: me.identity, name: me.name, text, lang, tr: {}, at: Date.now(), kind: "chat", self: true, status: "sending" });
      bus.publish({ t: "chat", cid, text, lang });

      const targets = new Set<string>();
      room.remoteParticipants.forEach((p) => {
        const l = p.attributes?.lang;
        if (l && l !== lang) targets.add(l);
      });
      const res = await liveApi<{ id: string; translations: Record<string, string> }>("chat", {
        room: roomName, kind: "chat", text, lang, targets: Array.from(targets), recordingId: recRef.current || undefined,
      });
      if (!res.ok) {
        upsert(key, { status: "failed" });
        if (res.status === 429) bus.publish({ t: "chat-del", cid });
        return false;
      }
      const tr = res.data?.translations || {};
      upsert(key, { id: res.data?.id, tr, status: undefined });
      bus.publish({ t: "chat-tr", cid, id: res.data?.id, tr });
      return true;
    },
    [bus, room, roomName, upsert],
  );

  const sendFile = useCallback(
    async (file: File) => {
      if (file.size > MAX_FILE_BYTES) return "TOO_BIG";
      const me = meRef.current;
      const key = `${me.identity}:file:${uid()}`;
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      const meta = { name: file.name.slice(0, 120), size: file.size, mime: file.type || "application/octet-stream", url, progress: 0 };
      upsert(key, {}, { key, who: me.identity, name: me.name, text: "", lang: "", tr: {}, at: Date.now(), kind: "file", self: true, status: "sending", file: meta });
      try {
        await room.localParticipant.sendFile(file, {
          topic: FILES_TOPIC,
          mimeType: meta.mime,
          onProgress: (p) => upsert(key, { file: { ...meta, progress: p } }),
        });
        upsert(key, { status: undefined, file: { ...meta, progress: 1 } });
        return "OK";
      } catch {
        upsert(key, { status: "failed" });
        return "FAILED";
      }
    },
    [room, upsert],
  );

  return { items, send, sendFile };
}

/** Partes de un texto con enlaces (solo http/https) para pintarlos como links seguros. */
export function linkify(text: string): Array<{ text: string; href?: string }> {
  const out: Array<{ text: string; href?: string }> = [];
  const re = /\bhttps?:\/\/[^\s<>"']+/gi;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    let url = m[0];
    while (/[.,;:!?)\]]$/.test(url)) url = url.slice(0, -1);
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: url, href: url });
    last = m.index + url.length;
    re.lastIndex = last;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
