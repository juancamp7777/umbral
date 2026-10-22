"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";
import { authJsonHeaders } from "@/lib/auth-fetch";
import { tokenizeText } from "@/lib/ubrl-links";
import { useCommunityChatActive } from "@/lib/ubrl-scope";
import { useTenant } from "@/context/TenantContext";

/**
 * 💬 UBRL — chat de ayuda (soporte de Umbral o de una comunidad).
 * Inspirado en el webchat Beast: mensajes optimistas (se ven al instante y se marcan si fallan),
 * mezcla de mensajes por id sin duplicados, avatar solo al final de cada racha y texto seguro
 * (sin HTML; los enlaces pasan por isSafeUrl).
 */

export type UbrlMsg = {
  id: number | string;
  sender: "visitor" | "bot" | "agent";
  body: string;
  created_at: string;
  image_url?: string | null;
  /** Vista previa local de una captura que todavía se está enviando */
  local_image?: string | null;
  actions?: { label: string; href: string }[] | null;
  failed?: boolean;
  pending?: boolean;
};

/** Reduce una captura a JPEG de máximo 1600 px (pesa poco y la IA la lee igual de bien). */
export async function compressImage(file: Blob): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = url;
    });
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * scale));
    c.height = Math.max(1, Math.round(img.height * scale));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function RichText({ text }: { text: string }) {
  return (
    <>
      {tokenizeText(text).map((tk, i) =>
        tk.type === "br" ? (
          <br key={i} />
        ) : tk.type === "link" ? (
          <a key={i} href={tk.href} target="_blank" rel="noopener noreferrer" className="underline decoration-white/40 underline-offset-2 hover:decoration-white break-all">
            {tk.value}
          </a>
        ) : (
          <span key={i}>{tk.value}</span>
        ),
      )}
    </>
  );
}

export function mergeMessages(list: UbrlMsg[], incoming: UbrlMsg[]): UbrlMsg[] {
  const byId = new Map<string, UbrlMsg>();
  for (const m of list) byId.set(String(m.id), m);
  for (const m of incoming) byId.set(String(m.id), m);
  return Array.from(byId.values()).sort((a, b) => {
    const ta = new Date(a.created_at).getTime();
    const tb = new Date(b.created_at).getTime();
    return ta - tb || String(a.id).localeCompare(String(b.id));
  });
}

const clock = (v: string) => {
  try {
    return new Date(v).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  } catch {
    return "";
  }
};

const store = {
  get(k: string) {
    try {
      return JSON.parse(localStorage.getItem(k) || "null");
    } catch {
      return null;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
  del(k: string) {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};

export function MessageList({ messages, lang, viewer, onRetry }: { messages: UbrlMsg[]; lang: string; viewer: "visitor" | "agent"; onRetry?: (m: UbrlMsg) => void }) {
  return (
    <>
      {messages.map((m, i) => {
        const mine = viewer === "visitor" ? m.sender === "visitor" : m.sender === "agent";
        const next = messages[i + 1];
        const runEnds = !next || next.sender !== m.sender || !!m.failed;
        const who = m.sender === "bot" ? "UBRL" : m.sender === "agent" ? tL(lang, "Equipo", "Team") : tL(lang, "Visitante", "Visitor");
        return (
          <div key={m.id} className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"} ${runEnds ? "mb-3" : "mb-1"}`}>
            {!mine && (
              <div className={`w-7 h-7 shrink-0 rounded-full grid place-items-center text-[10px] font-black ${runEnds ? "" : "invisible"} ${m.sender === "bot" ? "bg-[var(--brand,#7c3aed)] text-white" : "bg-white/15 text-white"}`} aria-hidden>
                {m.sender === "bot" ? "U" : m.sender === "agent" ? "👤" : "🙂"}
              </div>
            )}
            <div className={`max-w-[80%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
              <div
                className={`px-3.5 py-2 text-[14px] leading-snug whitespace-pre-wrap break-words rounded-2xl ${
                  mine ? "bg-[var(--brand,#7c3aed)] text-white rounded-br-md" : m.sender === "agent" ? "bg-emerald-500/15 border border-emerald-400/25 text-white rounded-bl-md" : "bg-white/[0.07] border border-white/10 text-white/90 rounded-bl-md"
                } ${m.pending ? "opacity-60" : ""}`}
              >
                {(m.image_url || m.local_image) && (
                  <a href={m.image_url || undefined} target="_blank" rel="noopener noreferrer" className="block -mx-1 -mt-0.5 mb-1.5">
                    <img
                      src={m.image_url || m.local_image || ""}
                      alt={tL(lang, "Captura enviada", "Screenshot sent")}
                      className="rounded-xl max-h-56 w-auto object-contain bg-black/30"
                    />
                  </a>
                )}
                {m.body !== "📷" && <RichText text={m.body} />}
              </div>
              {!!m.actions?.length && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {m.actions.map((a, k) =>
                    a.href.startsWith("/") && !a.href.startsWith("//") ? (
                      <a key={k} href={a.href} className="px-3 py-1.5 rounded-full text-[12px] font-bold border border-[var(--brand,#7c3aed)]/60 text-violet-100 hover:bg-[var(--brand,#7c3aed)]/20">
                        {a.label}
                      </a>
                    ) : null,
                  )}
                </div>
              )}
              {m.failed && onRetry ? (
                <button type="button" onClick={() => onRetry(m)} className="mt-1 text-[11px] font-bold text-red-300 underline">
                  {tL(lang, "No se envió. Toca para reintentar.", "Not sent. Tap to retry.")}
                </button>
              ) : (
                runEnds && <span className="mt-1 text-[10px] text-white/35">{`${!mine ? `${who} · ` : ""}${clock(m.created_at)}`}</span>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}

type Props = { communityId?: string | null; communityTitle?: string };

export default function UbrlChat({ communityId = null, communityTitle }: Props) {
  const { lang } = useLang();
  const pathname = usePathname();
  const communityOpen = useCommunityChatActive();
  const tenant = useTenant();
  const key = `ubrl:${communityId || "umbral"}`;

  const [open, setOpen] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<"bot" | "human" | "closed">("bot");
  const [messages, setMessages] = useState<UbrlMsg[]>([]);
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const [unread, setUnread] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const lastId = useRef(0);
  const seen = useRef(0);

  const ingest = useCallback((incoming: UbrlMsg[]) => {
    if (!incoming?.length) return;
    for (const m of incoming) if (typeof m.id === "number" && m.id > lastId.current) lastId.current = m.id;
    setMessages((prev) => mergeMessages(prev, incoming));
  }, []);

  const start = useCallback(
    async (fresh = false) => {
      setError("");
      const saved = fresh ? null : store.get(key);
      try {
        const res = await fetch("/api/ubrl/session", {
          method: "POST",
          headers: await authJsonHeaders(),
          body: JSON.stringify({ communityId, threadId: saved?.threadId, token: saved?.token, lang }),
        });
        const data = await res.json();
        if (!res.ok || !data?.threadId) throw new Error(data?.error || "ERROR");
        setThreadId(data.threadId);
        setToken(data.token);
        setStatus(data.status);
        lastId.current = 0;
        setMessages([]);
        ingest(data.messages || []);
        store.set(key, { threadId: data.threadId, token: data.token });
      } catch (e: any) {
        setError(
          e?.message === "RATE_LIMIT"
            ? tL(lang, "Abriste muchos chats seguidos. Espera unos minutos.", "You opened many chats in a row. Wait a few minutes.")
            : tL(lang, "No se pudo abrir el chat. Revisa tu conexión e inténtalo de nuevo.", "Couldn't open the chat. Check your connection and try again."),
        );
      }
    },
    [communityId, key, lang, ingest],
  );

  // Abrir: retomar la conversación guardada o empezar una
  useEffect(() => {
    if (open && !threadId) start();
  }, [open, threadId, start]);

  // Mensajes nuevos (de una persona del equipo) mientras el chat está abierto; más lento si está cerrado
  useEffect(() => {
    if (!threadId || !token) return;
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/ubrl/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ threadId, token, after: lastId.current }),
        });
        if (res.status === 403) {
          store.del(key);
          return;
        }
        const data = await res.json();
        if (stop) return;
        if (data?.status) setStatus(data.status);
        ingest(data?.messages || []);
      } catch {}
    };
    const id = window.setInterval(tick, open ? 3500 : 20000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [threadId, token, open, key, ingest]);

  // Contador de no leídos cuando el chat está cerrado
  useEffect(() => {
    const others = messages.filter((m) => m.sender !== "visitor").length;
    if (open) {
      seen.current = others;
      setUnread(0);
    } else setUnread(Math.max(0, others - seen.current));
  }, [messages, open]);

  // Escape cierra el panel aunque el foco no esté dentro
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing, open]);

  const pickImage = async (file?: Blob | null) => {
    if (!file || !file.type?.startsWith("image/")) return;
    try {
      setImage(await compressImage(file));
      setError("");
    } catch {
      setError(tL(lang, "No se pudo leer esa imagen. Prueba con otra captura.", "Couldn't read that image. Try another screenshot."));
    }
  };

  const send = async (body: string, retryId?: string, retryImage?: string | null) => {
    const clean = body.trim();
    const img = retryId ? retryImage || null : image;
    if ((!clean && !img) || !threadId || !token || busy) return;
    const tempId = retryId || `tmp-${Date.now()}`;
    setMessages((prev) =>
      mergeMessages(prev.filter((m) => m.id !== tempId), [
        { id: tempId, sender: "visitor", body: clean || "📷", local_image: img, created_at: new Date().toISOString(), pending: true },
      ]),
    );
    if (!retryId) {
      setText("");
      setImage(null);
    }
    setBusy(true);
    if (status === "bot") setTyping(true);
    try {
      const res = await fetch("/api/ubrl/send", {
        method: "POST",
        headers: await authJsonHeaders(),
        body: JSON.stringify({ threadId, token, text: clean, image: img || undefined, lang }),
      });
      const data = await res.json();
      if (res.status === 409) {
        setStatus("closed");
        throw new Error("CLOSED");
      }
      if (!res.ok) throw new Error(data?.error || "ERROR");
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      ingest(data.messages || []);
      if (data.status) setStatus(data.status);
    } catch (e: any) {
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)));
      if (e?.message === "RATE_LIMIT") setError(tL(lang, "Vas muy rápido. Espera un momento antes de escribir otra vez.", "You're going too fast. Wait a moment before writing again."));
      if (e?.message === "BAD_IMAGE") setError(tL(lang, "Esa imagen es muy pesada o no es válida. Manda una captura (JPG o PNG).", "That image is too large or not valid. Send a screenshot (JPG or PNG)."));
    } finally {
      setBusy(false);
      setTyping(false);
    }
  };

  // Una sola burbuja: en la página de una comunidad manda la de la comunidad
  if (!communityId && (communityOpen || pathname?.startsWith("/inbox") || pathname?.startsWith("/live"))) return null;

  const title = communityId ? communityTitle || tL(lang, "Esta comunidad", "This community") : tenant?.name || "Umbral";

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={tL(lang, "Abrir chat de ayuda", "Open help chat")}
          className="ubrl-launcher fixed bottom-5 right-5 z-[7500] h-14 pl-4 pr-5 rounded-full flex items-center gap-2.5 text-white font-display font-bold shadow-[0_12px_40px_rgba(124,58,237,0.45)] bg-[var(--brand,#7c3aed)] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white transition"
        >
          <span className="relative grid place-items-center w-8 h-8 rounded-full bg-white/15 text-sm font-black" aria-hidden>
            U
            <span className="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[var(--brand,#7c3aed)]" />
          </span>
          <span className="text-[15px]">{tL(lang, "¿Dudas? Pregúntale a UBRL", "Questions? Ask UBRL")}</span>
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-500 text-[11px] font-black grid place-items-center">{unread}</span>
          )}
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label={tL(lang, "Chat de ayuda UBRL", "UBRL help chat")}
          className="fixed z-[7600] inset-0 sm:inset-auto sm:bottom-5 sm:right-5 sm:w-[380px] sm:h-[600px] sm:max-h-[calc(100vh-40px)] flex flex-col bg-[#0b0a12] sm:rounded-3xl border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.7)] overflow-hidden"
        >
          <header className="relative px-4 py-3.5 flex items-center gap-3 bg-gradient-to-br from-[var(--brand,#7c3aed)] to-[#3b1d7a]">
            <div className="w-10 h-10 rounded-2xl bg-white/15 grid place-items-center font-display font-black text-white" aria-hidden>
              U
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display font-bold text-white text-[15px] leading-tight truncate">UBRL · {title}</p>
              <p className="text-[12px] text-white/75 flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${status === "human" ? "bg-amber-300" : "bg-emerald-300"}`} />
                {status === "human"
                  ? tL(lang, "Te atiende una persona del equipo", "A person on the team is helping you")
                  : status === "closed"
                    ? tL(lang, "Conversación cerrada", "Conversation closed")
                    : tL(lang, "Asistente con IA · responde al momento", "AI assistant · replies instantly")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={tL(lang, "Cerrar chat", "Close chat")}
              className="w-9 h-9 rounded-full grid place-items-center text-white/80 hover:text-white hover:bg-white/10 text-xl"
            >
              ×
            </button>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto px-3.5 py-4" aria-live="polite">
            {!threadId && !error && <p className="text-center text-white/40 text-sm mt-10">{tL(lang, "Abriendo el chat…", "Opening the chat…")}</p>}
            <MessageList messages={messages} lang={lang} viewer="visitor" onRetry={(m) => send(m.body === "📷" ? "" : m.body, String(m.id), m.local_image)} />
            {typing && (
              <div className="flex items-center gap-2 mb-3" aria-label={tL(lang, "UBRL está escribiendo", "UBRL is typing")}>
                <div className="w-7 h-7 rounded-full grid place-items-center text-[10px] font-black bg-[var(--brand,#7c3aed)] text-white">U</div>
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-white/[0.07] border border-white/10 flex gap-1">
                  <span className="ubrl-dot" />
                  <span className="ubrl-dot" style={{ animationDelay: "0.15s" }} />
                  <span className="ubrl-dot" style={{ animationDelay: "0.3s" }} />
                </div>
              </div>
            )}
            {error && (
              <div className="text-center mt-6">
                <p className="text-sm text-red-300">{error}</p>
                {!threadId && (
                  <button type="button" onClick={() => start()} className="mt-3 text-sm font-bold text-white underline">
                    {tL(lang, "Intentar de nuevo", "Try again")}
                  </button>
                )}
              </div>
            )}
          </div>

          {status === "closed" ? (
            <div className="p-4 border-t border-white/10 text-center">
              <p className="text-sm text-white/60 mb-3">{tL(lang, "Esta conversación se cerró.", "This conversation was closed.")}</p>
              <button type="button" onClick={() => start(true)} className="px-5 py-2.5 rounded-full bg-[var(--brand,#7c3aed)] text-white font-bold text-sm">
                {tL(lang, "Empezar una nueva", "Start a new one")}
              </button>
            </div>
          ) : (
            <form
              className="p-3 border-t border-white/10"
              onSubmit={(e) => {
                e.preventDefault();
                send(text);
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                pickImage(e.dataTransfer.files?.[0]);
              }}
            >
              {image && (
                <div className="mb-2 flex items-center gap-2">
                  <img src={image} alt={tL(lang, "Captura lista para enviar", "Screenshot ready to send")} className="h-14 w-14 rounded-lg object-cover border border-white/15" />
                  <span className="text-[12px] text-white/60 flex-1">{tL(lang, "Captura lista. Escribe algo o envíala así.", "Screenshot ready. Add a note or send it as is.")}</span>
                  <button type="button" onClick={() => setImage(null)} className="text-[12px] font-bold text-white/70 underline">
                    {tL(lang, "Quitar", "Remove")}
                  </button>
                </div>
              )}
              <div className="flex items-end gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  pickImage(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={!threadId || busy}
                aria-label={tL(lang, "Adjuntar captura", "Attach screenshot")}
                title={tL(lang, "Adjuntar captura (también puedes pegarla con Ctrl+V)", "Attach screenshot (you can also paste it with Ctrl+V)")}
                className="h-11 w-11 shrink-0 rounded-full border border-white/15 text-white/80 hover:text-white hover:bg-white/5 grid place-items-center disabled:opacity-40"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <circle cx="9" cy="11" r="2" />
                  <path d="M21 17l-5-5-8 8" />
                </svg>
              </button>
              <textarea
                onPaste={(e) => {
                  const f = Array.from(e.clipboardData?.files || []).find((x) => x.type.startsWith("image/"));
                  if (f) {
                    e.preventDefault();
                    pickImage(f);
                  }
                }}
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, 1500))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(text);
                  }
                }}
                rows={1}
                placeholder={image ? tL(lang, "¿Qué quieres saber de esta captura?", "What do you want to know about this screenshot?") : tL(lang, "Escribe o pega una captura…", "Type or paste a screenshot…")}
                aria-label={tL(lang, "Mensaje", "Message")}
                disabled={!threadId}
                className="flex-1 resize-none max-h-32 min-h-[44px] px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/10 text-white text-[14px] placeholder:text-white/35 focus:outline-none focus:border-[var(--brand,#7c3aed)]"
              />
              <button
                type="submit"
                disabled={(!text.trim() && !image) || busy || !threadId}
                aria-label={tL(lang, "Enviar", "Send")}
                className="h-11 w-11 shrink-0 rounded-full bg-[var(--brand,#7c3aed)] text-white grid place-items-center disabled:opacity-40"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M4 12l16-8-6 16-2-7-8-1z" fill="currentColor" />
                </svg>
              </button>
              </div>
            </form>
          )}
          <p className="pb-2 text-center text-[10px] text-white/30">{tL(lang, "UBRL puede equivocarse. Nunca te pedirá contraseñas.", "UBRL can make mistakes. It will never ask for passwords.")}</p>
        </section>
      )}
    </>
  );
}
