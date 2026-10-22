"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { authJsonHeaders } from "@/lib/auth-fetch";
import { MessageList, type UbrlMsg } from "@/components/UbrlChat";

/**
 * 💬 Mensajes — la bandeja de UBRL.
 * UBRL responde solo; aquí llegan las conversaciones que pidieron una persona (arriba) y el resto para revisar.
 * El admin ve el soporte de Umbral y todas las comunidades; cada creador, las de sus comunidades.
 */

type Thread = {
  id: string;
  community_id: string | null;
  community_title: string | null;
  brand_name?: string | null;
  visitor_name: string | null;
  status: "bot" | "human" | "closed";
  needs_human: boolean;
  unread_for_agent: number;
  last_message_at: string;
  handoff_reason?: string | null;
  last?: { sender: string; body: string; created_at: string } | null;
};

const ago = (v: string, lang: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(v).getTime()) / 60000));
  if (m < 1) return tL(lang, "ahora", "now");
  if (m < 60) return tL(lang, `hace ${m} min`, `${m} min ago`);
  const h = Math.round(m / 60);
  if (h < 24) return tL(lang, `hace ${h} h`, `${h} h ago`);
  return tL(lang, `hace ${Math.round(h / 24)} d`, `${Math.round(h / 24)} d ago`);
};

export default function InboxPage() {
  const { lang } = useLang();
  const { user, isLoading: loading } = useAuth() as any;
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [denied, setDenied] = useState(false);
  // ?thread=<id> abre esa conversación directamente (por ejemplo, desde el CRM)
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("thread");
    if (t && /^[0-9a-f-]{36}$/i.test(t)) setActive(t);
  }, []);
  const [messages, setMessages] = useState<UbrlMsg[]>([]);
  const [current, setCurrent] = useState<{ status: string; community_id: string | null; visitor_name: string | null; handoff_reason?: string | null; user_id?: string | null } | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetch("/api/ubrl/inbox", { headers: await authJsonHeaders(), cache: "no-store" });
      if (res.status === 401) return setDenied(true);
      const data = await res.json();
      setThreads(data?.threads || []);
    } catch {
    } finally {
      setLoaded(true);
    }
  }, []);

  const act = useCallback(async (id: string, action: "read" | "reply" | "to_bot" | "close", body?: string) => {
    const res = await fetch("/api/ubrl/inbox/thread", {
      method: "POST",
      headers: await authJsonHeaders(),
      body: JSON.stringify({ threadId: id, action, text: body }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || "ERROR");
    setMessages(data.messages || []);
    setCurrent(data.thread || null);
    return data;
  }, []);

  useEffect(() => {
    if (!user) return;
    loadThreads();
    const id = window.setInterval(() => !document.hidden && loadThreads(), 6000);
    return () => window.clearInterval(id);
  }, [user, loadThreads]);

  // Conversación abierta: se refresca sola
  useEffect(() => {
    if (!active) return;
    act(active, "read").catch(() => {});
    const id = window.setInterval(() => !document.hidden && act(active, "read").catch(() => {}), 4000);
    return () => window.clearInterval(id);
  }, [active, act]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  const run = async (action: "reply" | "to_bot" | "close") => {
    if (!active || busy) return;
    if (action === "reply" && !text.trim()) return;
    setBusy(true);
    setNote("");
    try {
      await act(active, action, text);
      if (action === "reply") setText("");
      if (action === "close") setActive(null);
      setNote(
        action === "reply"
          ? tL(lang, "Respuesta enviada.", "Reply sent.")
          : action === "to_bot"
            ? tL(lang, "UBRL vuelve a responder esta conversación.", "UBRL is answering this conversation again.")
            : tL(lang, "Conversación cerrada.", "Conversation closed."),
      );
      loadThreads();
    } catch {
      setNote(tL(lang, "No se pudo completar. Inténtalo de nuevo.", "Couldn't complete that. Try again."));
    } finally {
      setBusy(false);
    }
  };

  if (!loading && !user) {
    return (
      <main className="min-h-screen grid place-items-center px-4 text-center text-white">
        <div>
          <h1 className="font-display text-2xl font-bold mb-2">{tL(lang, "Mensajes", "Messages")}</h1>
          <p className="text-white/60 mb-5">{tL(lang, "Inicia sesión para ver las conversaciones de tus comunidades.", "Log in to see your communities' conversations.")}</p>
          <Link href="/login" className="px-5 py-2.5 rounded-full bg-[var(--brand,#7c3aed)] font-bold">
            {tL(lang, "Iniciar sesión", "Log in")}
          </Link>
        </div>
      </main>
    );
  }

  const waiting = threads.filter((t) => t.needs_human).length;

  return (
    <main className="min-h-screen pt-16 pb-6 px-3 sm:px-6 text-white">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h1 className="font-display text-3xl font-bold">{tL(lang, "Mensajes", "Messages")}</h1>
            <p className="text-white/55 text-sm mt-1 max-w-xl">
              {tL(
                lang,
                "UBRL responde solo a tus visitantes y miembros. Cuando alguien pide una persona o UBRL no sabe algo, la conversación aparece aquí arriba.",
                "UBRL answers your visitors and members on its own. When someone asks for a person or UBRL doesn't know something, the conversation shows up here at the top.",
              )}
            </p>
          </div>
          <span className={`px-3 py-1.5 rounded-full text-sm font-bold ${waiting ? "bg-amber-400/15 text-amber-200 border border-amber-300/30" : "bg-white/5 text-white/60 border border-white/10"}`}>
            {waiting
              ? tL(lang, `${waiting} esperando respuesta`, `${waiting} waiting for a reply`)
              : tL(lang, "Nadie esperando", "No one waiting")}
          </span>
        </div>

        {denied ? (
          <p className="text-white/60">{tL(lang, "Tu sesión expiró. Vuelve a iniciar sesión.", "Your session expired. Log in again.")}</p>
        ) : (
          <div className="grid md:grid-cols-[340px_1fr] gap-4 h-[calc(100vh-200px)] min-h-[480px]">
            <aside className={`rounded-3xl border border-white/10 bg-[#0b0a12] overflow-y-auto ${active ? "hidden md:block" : ""}`}>
              {!loaded ? (
                <p className="p-6 text-white/40 text-sm">{tL(lang, "Cargando…", "Loading…")}</p>
              ) : threads.length === 0 ? (
                <div className="p-6 text-sm text-white/55">
                  <p className="font-bold text-white mb-1">{tL(lang, "Todavía no hay conversaciones", "No conversations yet")}</p>
                  {tL(lang, "Cuando alguien escriba en el chat de tu comunidad, la verás aquí.", "When someone writes in your community's chat, you'll see it here.")}
                </div>
              ) : (
                <ul>
                  {threads.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setActive(t.id);
                          setNote("");
                        }}
                        className={`w-full text-left px-4 py-3.5 border-b border-white/5 hover:bg-white/[0.05] transition ${active === t.id ? "bg-white/[0.07]" : ""}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold truncate flex-1">{t.visitor_name || tL(lang, "Visitante", "Visitor")}</span>
                          <span className="text-[11px] text-white/40 shrink-0">{ago(t.last_message_at, lang)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/[0.07] text-white/70 truncate max-w-[60%]">
                            {t.community_id ? t.community_title || tL(lang, "Comunidad", "Community") : t.brand_name ? `${tL(lang, "Soporte", "Support")} · ${t.brand_name}` : tL(lang, "Soporte de Umbral", "Umbral support")}
                          </span>
                          {t.needs_human ? (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200">{tL(lang, "Pide una persona", "Wants a person")}</span>
                          ) : t.status === "bot" ? (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--brand,#7c3aed)]/20 text-violet-200">{tL(lang, "UBRL atiende", "UBRL handling")}</span>
                          ) : (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-400/15 text-emerald-200">{tL(lang, "Con el equipo", "With the team")}</span>
                          )}
                          {t.unread_for_agent > 0 && <span className="ml-auto min-w-5 h-5 px-1 rounded-full bg-red-500 text-[11px] font-black grid place-items-center">{t.unread_for_agent}</span>}
                        </div>
                        {t.last && <p className="text-[13px] text-white/50 mt-1.5 truncate">{t.last.sender === "agent" ? `${tL(lang, "Tú", "You")}: ` : t.last.sender === "bot" ? "UBRL: " : ""}{t.last.body}</p>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </aside>

            <section className={`rounded-3xl border border-white/10 bg-[#0b0a12] flex flex-col overflow-hidden ${active ? "" : "hidden md:flex"}`}>
              {!active ? (
                <div className="flex-1 grid place-items-center text-white/40 text-sm p-6 text-center">{tL(lang, "Elige una conversación para leerla y responder.", "Pick a conversation to read and reply.")}</div>
              ) : (
                <>
                  <header className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setActive(null)} className="md:hidden text-white/70 text-sm mr-1" aria-label={tL(lang, "Volver", "Back")}>
                      ←
                    </button>
                    <p className="font-bold flex-1 min-w-0 truncate">
                      {current?.visitor_name || tL(lang, "Visitante", "Visitor")}
                      <span className="ml-2 text-[11px] font-normal text-white/45">
                        {current?.user_id ? tL(lang, "con cuenta", "has an account") : tL(lang, "sin iniciar sesión", "not logged in")}
                      </span>
                    </p>
                    {current?.status === "human" && (
                      <button type="button" disabled={busy} onClick={() => run("to_bot")} className="px-3 py-1.5 rounded-full text-[12px] font-bold border border-white/15 hover:bg-white/5">
                        {tL(lang, "Devolver a UBRL", "Hand back to UBRL")}
                      </button>
                    )}
                    <button type="button" disabled={busy} onClick={() => run("close")} className="px-3 py-1.5 rounded-full text-[12px] font-bold border border-white/15 hover:bg-white/5">
                      {tL(lang, "Cerrar conversación", "Close conversation")}
                    </button>
                  </header>
                  {current?.handoff_reason && current.status !== "bot" && (
                    <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-2xl bg-amber-400/10 border border-amber-300/25 text-[13px] text-amber-100">
                      <span className="font-bold">{tL(lang, "Resumen de UBRL:", "UBRL summary:")}</span> {current.handoff_reason}
                    </div>
                  )}
                  <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4">
                    <MessageList messages={messages} lang={lang} viewer="agent" />
                  </div>
                  {note && <p className="px-4 pb-1 text-[12px] text-white/55">{note}</p>}
                  <form
                    className="p-3 border-t border-white/10 flex items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run("reply");
                    }}
                  >
                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value.slice(0, 1500))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          run("reply");
                        }
                      }}
                      rows={1}
                      placeholder={
                        current?.status === "bot"
                          ? tL(lang, "Escribe para tomar la conversación (UBRL deja de responder)…", "Type to take over (UBRL stops replying)…")
                          : tL(lang, "Escribe tu respuesta…", "Type your reply…")
                      }
                      aria-label={tL(lang, "Respuesta", "Reply")}
                      className="flex-1 resize-none max-h-32 min-h-[44px] px-4 py-3 rounded-2xl bg-white/[0.06] border border-white/10 text-white text-[14px] placeholder:text-white/35 focus:outline-none focus:border-[var(--brand,#7c3aed)]"
                    />
                    <button type="submit" disabled={!text.trim() || busy} className="h-11 px-5 rounded-full bg-[var(--brand,#7c3aed)] font-bold text-sm disabled:opacity-40">
                      {tL(lang, "Responder", "Reply")}
                    </button>
                  </form>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
