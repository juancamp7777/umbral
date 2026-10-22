"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { tL } from "@/lib/languages";
import { supabase } from "@/lib/supabaseClient";
import { type Contact, type Stage, initials, SOURCE_LABEL } from "./crm-types";

/**
 * Ficha de un contacto: etapa, etiquetas, notas, recordatorios y su historia (compras, chat y movimientos).
 * Todo se guarda al momento.
 */

type Hist = { at: string; kind: string; body: string; amount: number | null; ref: string | null };
type Task = { id: string; body: string; due_at: string; done: boolean };
type Ev = { id: number; kind: string; body: string; created_at: string };

export default function CrmContactPanel({
  lang,
  userId,
  contact,
  stages,
  communityName,
  onClose,
  onMove,
  onChange,
  onTasksChanged,
  onDeleted,
  say,
}: {
  lang: string;
  userId: string;
  contact: Contact;
  stages: Stage[];
  communityName: string | null;
  onClose: () => void;
  onMove: (stageId: string) => void;
  onChange: (p: Partial<Contact>) => void;
  onTasksChanged: () => void;
  onDeleted: () => void;
  say: (t: string) => void;
}) {
  const [hist, setHist] = useState<Hist[] | null>(null);
  const [events, setEvents] = useState<Ev[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState(contact.notes || "");
  const [tag, setTag] = useState("");
  const [taskText, setTaskText] = useState("");
  const [taskDate, setTaskDate] = useState(() => new Date(Date.now() + 864e5).toISOString().slice(0, 10));
  const fmt = (v: string) => new Date(v).toLocaleString(lang === "en" ? "en-US" : "es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  const loadSide = async () => {
    const [h, ev, tk] = await Promise.all([
      supabase.rpc("crm_contact_history", { p_contact: contact.id }),
      supabase.from("crm_events").select("id, kind, body, created_at").eq("contact_id", contact.id).order("created_at", { ascending: false }).limit(40),
      supabase.from("crm_tasks").select("id, body, due_at, done").eq("contact_id", contact.id).order("done").order("due_at").limit(40),
    ]);
    setHist((h.data as Hist[]) || []);
    setEvents((ev.data as Ev[]) || []);
    setTasks((tk.data as Task[]) || []);
  };

  useEffect(() => {
    loadSide();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [contact.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (p: Partial<Contact>) => {
    onChange(p);
    const { error } = await supabase.from("crm_contacts").update(p).eq("id", contact.id);
    if (error) say(tL(lang, "No se pudo guardar. Inténtalo de nuevo.", "Couldn't save. Try again."));
  };

  const addTag = async () => {
    const t = tag.trim().replace(/^#/, "").slice(0, 30);
    if (!t || contact.tags.includes(t)) return setTag("");
    await save({ tags: [...contact.tags, t] });
    setTag("");
  };

  const addTask = async () => {
    const body = taskText.trim().slice(0, 300);
    if (!body) return;
    const due = new Date(`${taskDate}T09:00:00`);
    const { error } = await supabase.from("crm_tasks").insert({ owner_id: userId, contact_id: contact.id, body, due_at: due.toISOString() });
    if (error) return say(tL(lang, "No se pudo crear el recordatorio.", "Couldn't create the reminder."));
    setTaskText("");
    loadSide();
    onTasksChanged();
  };

  const toggleTask = async (t: Task) => {
    setTasks((l) => l.map((x) => (x.id === t.id ? { ...x, done: !t.done } : x)));
    await supabase.from("crm_tasks").update({ done: !t.done }).eq("id", t.id);
    onTasksChanged();
  };

  const remove = async () => {
    if (!window.confirm(tL(lang, `¿Quitar a ${contact.name} del CRM?`, `Remove ${contact.name} from the CRM?`))) return;
    const { error } = await supabase.from("crm_contacts").delete().eq("id", contact.id);
    if (error) return say(tL(lang, "No se pudo quitar.", "Couldn't remove it."));
    onDeleted();
  };

  // La conversación con UBRL más reciente de esta persona (para abrirla en Mensajes)
  const chatRef = contact.ubrl_thread_id || (hist || []).find((h) => h.kind.startsWith("chat_") && h.ref)?.ref || null;

  const timeline = [
    ...(hist || []).map((h) => ({ ...h, key: `h-${h.at}-${h.kind}-${h.body.slice(0, 12)}` })),
    ...events.map((e) => ({ at: e.created_at, key: `e-${e.id}`, kind: `ev_${e.kind}`, body: e.body, amount: null, ref: null })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  const line = (k: string, body: string, amount: number | null) => {
    if (k === "purchase") return `🛒 ${tL(lang, "Compró", "Bought")} ${body}${amount != null ? ` · US$${Number(amount).toFixed(2)}` : ""}`;
    if (k === "chat_visitor") return `💬 ${tL(lang, "Escribió", "Wrote")}: ${body}`;
    if (k === "chat_bot") return `🤖 UBRL: ${body}`;
    if (k === "chat_agent") return `👤 ${tL(lang, "Equipo", "Team")}: ${body}`;
    if (k === "ev_stage") return `➡️ ${tL(lang, "Movido a", "Moved to")} ${body}`;
    if (k === "ev_created") return `✨ ${tL(lang, "Agregado al CRM", "Added to the CRM")}`;
    return body;
  };

  return (
    <div className="crm-drawer-wrap" onClick={onClose}>
      <aside className="crm-drawer" role="dialog" aria-label={contact.name} onClick={(e) => e.stopPropagation()}>
        <header className="flex items-start gap-3">
          <span className="crm-av crm-av--lg" aria-hidden>
            {contact.avatar_url ? <img src={contact.avatar_url} alt="" /> : initials(contact.name)}
          </span>
          <div className="min-w-0 flex-1">
            {contact.source === "manual" ? (
              <input defaultValue={contact.name} maxLength={120} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== contact.name && save({ name: e.target.value.trim() })} aria-label={tL(lang, "Nombre", "Name")} className="crm-input w-full font-bold text-lg" />
            ) : (
              <h2 className="font-display text-xl font-bold truncate">{contact.name}</h2>
            )}
            <p className="text-[13px] text-white/50">
              {SOURCE_LABEL(contact.source, lang)}
              {communityName ? ` · ${communityName}` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={tL(lang, "Cerrar", "Close")} className="crm-icon text-xl">
            ×
          </button>
        </header>

        <div className="grid grid-cols-2 gap-2 mt-4">
          <div className="crm-stat">
            <span>{tL(lang, "Compras", "Purchases")}</span>
            <b>{contact.purchases_count}</b>
          </div>
          <div className="crm-stat">
            <span>{tL(lang, "Ha pagado", "Has paid")}</span>
            <b>US${Number(contact.value || 0).toFixed(2)}</b>
          </div>
        </div>

        <label className="crm-label">{tL(lang, "Etapa", "Stage")}</label>
        <select value={contact.stage_id || ""} onChange={(e) => onMove(e.target.value)} className="crm-input w-full">
          {stages.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        {contact.auto_stage && <p className="text-[12px] text-white/40 mt-1">{tL(lang, "Umbral la mueve solo cuando entra o compra. Si la mueves tú, se queda donde la pongas.", "Umbral moves them automatically when they join or buy. If you move them, they stay where you put them.")}</p>}

        <label className="crm-label">{tL(lang, "Etiquetas", "Tags")}</label>
        <div className="flex flex-wrap gap-1.5">
          {contact.tags.map((t) => (
            <button key={t} type="button" onClick={() => save({ tags: contact.tags.filter((x) => x !== t) })} className="crm-tag crm-tag--on" title={tL(lang, "Quitar etiqueta", "Remove tag")}>
              #{t} ✕
            </button>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addTag();
            }}
          >
            <input value={tag} onChange={(e) => setTag(e.target.value)} placeholder={tL(lang, "+ etiqueta (VIP, interesado…)", "+ tag (VIP, interested…)")} aria-label={tL(lang, "Nueva etiqueta", "New tag")} className="crm-input py-1 text-[13px] w-44" />
          </form>
        </div>

        <label className="crm-label">{tL(lang, "Notas", "Notes")}</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value.slice(0, 5000))}
          onBlur={() => notes !== contact.notes && save({ notes })}
          rows={3}
          placeholder={tL(lang, "Lo que quieras recordar de esta persona…", "Anything you want to remember about this person…")}
          aria-label={tL(lang, "Notas", "Notes")}
          className="crm-input w-full resize-y"
        />

        <label className="crm-label">{tL(lang, "Recordatorios", "Reminders")}</label>
        <ul className="space-y-1.5">
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center gap-2 text-[14px]">
              <input type="checkbox" checked={t.done} onChange={() => toggleTask(t)} aria-label={t.body} />
              <span className={t.done ? "line-through text-white/35" : new Date(t.due_at) < new Date() ? "text-amber-200" : ""}>{t.body}</span>
              <span className="ml-auto text-[12px] text-white/40">{new Date(t.due_at).toLocaleDateString(lang === "en" ? "en-US" : "es-CO", { day: "numeric", month: "short" })}</span>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2 mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            addTask();
          }}
        >
          <input value={taskText} onChange={(e) => setTaskText(e.target.value)} placeholder={tL(lang, "Escribirle para ofrecerle el curso…", "Message them to offer the course…")} aria-label={tL(lang, "Recordatorio", "Reminder")} className="crm-input flex-1 min-w-0" />
          <input type="date" value={taskDate} onChange={(e) => setTaskDate(e.target.value)} aria-label={tL(lang, "Fecha", "Date")} className="crm-input w-36" />
          <button type="submit" disabled={!taskText.trim()} className="crm-btn crm-btn--main">
            +
          </button>
        </form>

        <div className="flex flex-wrap gap-2 mt-4">
          {chatRef && (
            <Link href={`/inbox?thread=${chatRef}`} className="crm-btn">
              💬 {tL(lang, "Ver en Mensajes", "See in Messages")}
            </Link>
          )}
          {contact.source === "manual" && (
            <button type="button" onClick={remove} className="crm-btn text-red-300">
              {tL(lang, "Quitar del CRM", "Remove from CRM")}
            </button>
          )}
        </div>

        <label className="crm-label">{tL(lang, "Historia", "History")}</label>
        {hist === null ? (
          <p className="text-white/40 text-sm">{tL(lang, "Cargando…", "Loading…")}</p>
        ) : timeline.length === 0 ? (
          <p className="text-white/40 text-sm">{tL(lang, "Todavía no hay movimientos.", "No activity yet.")}</p>
        ) : (
          <ol className="crm-timeline">
            {timeline.map((h) => (
              <li key={h.key}>
                <span className="text-[11px] text-white/40">{fmt(h.at)}</span>
                <p className="text-[13px] text-white/80 break-words">{line(h.kind, h.body, h.amount)}</p>
              </li>
            ))}
          </ol>
        )}
      </aside>
    </div>
  );
}
