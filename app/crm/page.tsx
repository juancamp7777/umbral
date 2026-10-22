"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import CrmContactPanel from "@/components/crm/CrmContactPanel";
import CrmStagesEditor from "@/components/crm/CrmStagesEditor";
import { type Contact, type Stage, ago, initials, SOURCE_LABEL } from "@/components/crm/crm-types";

/**
 * 📇 CRM de Umbral — embudos al estilo Magik.
 * Columnas = etapas (Interesados, Miembros, Compraron, Clientes fieles y las que el creador agregue).
 * Las personas llegan solas: miembros, compradores y quienes escribieron a UBRL. Se arrastran entre
 * columnas; al moverlas a mano, Umbral ya no las cambia de etapa solo.
 */

type Task = { id: string; contact_id: string; body: string; due_at: string; done: boolean };

export default function CrmPage() {
  const { lang } = useLang();
  const { user, isLoading, isCreator, isAdmin } = useAuth() as any;
  const [stages, setStages] = useState<Stage[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [communities, setCommunities] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [q, setQ] = useState("");
  const [community, setCommunity] = useState("all");
  const [tag, setTag] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editingStages, setEditingStages] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const toastTimer = useRef<number | null>(null);

  const say = (text: string, undo?: () => void) => {
    setToast({ text, undo });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 6000);
  };

  const load = useCallback(async () => {
    if (!user) return;
    const [st, ct, tk, cm] = await Promise.all([
      supabase.from("crm_stages").select("*").order("position"),
      supabase.from("crm_contacts").select("*").order("last_activity_at", { ascending: false, nullsFirst: false }).limit(1000),
      supabase.from("crm_tasks").select("id, contact_id, body, due_at, done").eq("done", false).order("due_at").limit(200),
      isAdmin ? supabase.from("communities").select("id, title").limit(200) : supabase.from("communities").select("id, title").eq("owner_id", user.id).limit(100),
    ]);
    setStages((st.data as Stage[]) || []);
    setContacts((ct.data as Contact[]) || []);
    setTasks((tk.data as Task[]) || []);
    setCommunities(cm.data || []);
    setLoading(false);
  }, [user, isAdmin]);

  const sync = useCallback(async () => {
    setSyncing(true);
    const { error } = await supabase.rpc("crm_sync");
    if (error) say(tL(lang, "No se pudo actualizar la lista. Inténtalo de nuevo.", "Couldn't refresh the list. Try again."));
    await load();
    setSyncing(false);
  }, [load, lang]);

  useEffect(() => {
    if (user) sync();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const allTags = useMemo(() => Array.from(new Set(contacts.flatMap((c) => c.tags || []))).sort(), [contacts]);
  const commName = useMemo(() => new Map(communities.map((c) => [c.id, c.title])), [communities]);
  const nextTask = useMemo(() => {
    const m = new Map<string, Task>();
    for (const t of tasks) if (!m.has(t.contact_id)) m.set(t.contact_id, t);
    return m;
  }, [tasks]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return contacts.filter(
      (c) =>
        (community === "all" || c.community_id === community) &&
        (!tag || c.tags?.includes(tag)) &&
        (!term || c.name.toLowerCase().includes(term) || c.tags?.some((t) => t.toLowerCase().includes(term)) || c.notes?.toLowerCase().includes(term)),
    );
  }, [contacts, q, community, tag]);

  const dueToday = useMemo(() => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    return tasks.filter((t) => new Date(t.due_at) <= end);
  }, [tasks]);

  const moveTo = async (contactId: string, stageId: string) => {
    const c = contacts.find((x) => x.id === contactId);
    if (!c || c.stage_id === stageId) return;
    const prev = { stage_id: c.stage_id, auto_stage: c.auto_stage };
    const target = stages.find((s) => s.id === stageId);
    setContacts((list) => list.map((x) => (x.id === contactId ? { ...x, stage_id: stageId, auto_stage: false } : x)));
    const { error } = await supabase.from("crm_contacts").update({ stage_id: stageId, auto_stage: false }).eq("id", contactId);
    if (error) {
      setContacts((list) => list.map((x) => (x.id === contactId ? { ...x, ...prev } : x)));
      return say(tL(lang, "No se pudo mover. Inténtalo de nuevo.", "Couldn't move it. Try again."));
    }
    await supabase.from("crm_events").insert({ owner_id: user.id, contact_id: contactId, kind: "stage", body: target?.name || "" });
    say(`${c.name} → ${target?.name || ""}`, async () => {
      setContacts((list) => list.map((x) => (x.id === contactId ? { ...x, ...prev } : x)));
      await supabase.from("crm_contacts").update(prev).eq("id", contactId);
      setToast(null);
    });
  };

  const addContact = async () => {
    const name = newName.trim().slice(0, 120);
    if (!name || !stages.length) return;
    const { data, error } = await supabase
      .from("crm_contacts")
      .insert({ owner_id: user.id, name, source: "manual", stage_id: stages[0].id, auto_stage: false, last_activity_at: new Date().toISOString() })
      .select("*")
      .single();
    if (error || !data) return say(tL(lang, "No se pudo agregar. Inténtalo de nuevo.", "Couldn't add it. Try again."));
    await supabase.from("crm_events").insert({ owner_id: user.id, contact_id: data.id, kind: "created", body: "" });
    setContacts((l) => [data as Contact, ...l]);
    setNewName("");
    setAdding(false);
    setOpenId(data.id);
  };

  if (!isLoading && !user) {
    return (
      <main className="min-h-screen grid place-items-center px-4 text-center text-white">
        <div>
          <h1 className="font-display text-2xl font-bold mb-2">CRM</h1>
          <p className="text-white/60 mb-5">{tL(lang, "Inicia sesión para ver a tus clientes.", "Log in to see your customers.")}</p>
          <Link href="/login" className="px-5 py-2.5 rounded-full bg-[var(--brand,#7c3aed)] font-bold">
            {tL(lang, "Iniciar sesión", "Log in")}
          </Link>
        </div>
      </main>
    );
  }
  if (!isLoading && user && !isCreator && !isAdmin) {
    return (
      <main className="min-h-screen grid place-items-center px-4 text-center text-white">
        <div>
          <h1 className="font-display text-2xl font-bold mb-2">CRM</h1>
          <p className="text-white/60 mb-5">{tL(lang, "El CRM es para quienes tienen una comunidad. Funda la tuya gratis.", "The CRM is for people who run a community. Found yours for free.")}</p>
          <Link href="/creator/new-community" className="px-5 py-2.5 rounded-full bg-[var(--brand,#7c3aed)] font-bold">
            {tL(lang, "Fundar mi comunidad", "Found my community")}
          </Link>
        </div>
      </main>
    );
  }

  const open = contacts.find((c) => c.id === openId) || null;

  return (
    <main className="crm min-h-screen pt-16 pb-6 text-white">
      <div className="px-4 sm:px-6">
        <div className="flex flex-wrap items-end gap-3 mb-4">
          <div className="flex-1 min-w-[220px]">
            <h1 className="font-display text-3xl font-bold">CRM</h1>
            <p className="text-white/55 text-sm mt-1">
              {tL(lang, "Tus clientes por etapa. Llegan solos desde tus comunidades, tus ventas y el chat de UBRL. Arrástralos para moverlos.", "Your customers by stage. They arrive on their own from your communities, your sales and the UBRL chat. Drag them to move them.")}
            </p>
          </div>
          <button type="button" onClick={sync} disabled={syncing} className="crm-btn">
            {syncing ? tL(lang, "Actualizando…", "Refreshing…") : tL(lang, "Actualizar", "Refresh")}
          </button>
          <button type="button" onClick={() => setEditingStages(true)} className="crm-btn">
            {tL(lang, "Editar etapas", "Edit stages")}
          </button>
          <button type="button" onClick={() => setAdding(true)} className="crm-btn crm-btn--main">
            + {tL(lang, "Contacto", "Contact")}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tL(lang, "Buscar por nombre, etiqueta o nota…", "Search by name, tag or note…")}
            aria-label={tL(lang, "Buscar", "Search")}
            className="crm-input w-full sm:w-72"
          />
          {communities.length > 1 && (
            <select value={community} onChange={(e) => setCommunity(e.target.value)} className="crm-input" aria-label={tL(lang, "Comunidad", "Community")}>
              <option value="all">{tL(lang, "Todas las comunidades", "All communities")}</option>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
          {allTags.slice(0, 12).map((t) => (
            <button key={t} type="button" onClick={() => setTag(tag === t ? null : t)} className={`crm-tag ${tag === t ? "crm-tag--on" : ""}`}>
              #{t}
            </button>
          ))}
        </div>

        {dueToday.length > 0 && (
          <div className="crm-today mb-4">
            <span className="font-bold text-amber-200 shrink-0">⏰ {tL(lang, "Para hoy", "For today")}</span>
            <div className="flex gap-2 overflow-x-auto">
              {dueToday.map((t) => {
                const c = contacts.find((x) => x.id === t.contact_id);
                return (
                  <button key={t.id} type="button" onClick={() => setOpenId(t.contact_id)} className="crm-today__item">
                    <b>{c?.name || "—"}</b> · {t.body}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <p className="px-6 text-white/40 text-sm">{tL(lang, "Cargando…", "Loading…")}</p>
      ) : (
        <div className="crm-board" role="list">
          {stages.map((s) => {
            const items = visible.filter((c) => c.stage_id === s.id);
            const total = items.reduce((a, c) => a + Number(c.value || 0), 0);
            return (
              <section
                key={s.id}
                role="listitem"
                aria-label={s.name}
                className={`crm-col ${overStage === s.id ? "crm-col--over" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOverStage(s.id);
                }}
                onDragLeave={() => setOverStage((v) => (v === s.id ? null : v))}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/plain") || dragId;
                  setOverStage(null);
                  if (id) moveTo(id, s.id);
                }}
              >
                <header className="crm-col__hd" style={{ ["--accent" as any]: s.color }}>
                  <span className="crm-col__title">{s.name}</span>
                  <span className="crm-col__cnt">{items.length}</span>
                </header>
                {total > 0 && <p className="crm-col__sum">US${total.toFixed(2)}</p>}
                <div className="crm-col__cards">
                  {items.length === 0 && <div className="crm-empty">{tL(lang, "Arrastra aquí", "Drop here")}</div>}
                  {items.map((c) => {
                    const t = nextTask.get(c.id);
                    const overdue = t && new Date(t.due_at) < new Date();
                    return (
                      <article
                        key={c.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", c.id);
                          setDragId(c.id);
                        }}
                        onDragEnd={() => setDragId(null)}
                        onClick={() => setOpenId(c.id)}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpenId(c.id))}
                        tabIndex={0}
                        aria-label={c.name}
                        className={`crm-card ${dragId === c.id ? "crm-card--drag" : ""}`}
                      >
                        <div className="crm-card__r1">
                          <span className="crm-av" aria-hidden>
                            {c.avatar_url ? <img src={c.avatar_url} alt="" /> : initials(c.name)}
                          </span>
                          <span className="crm-card__name">{c.name}</span>
                          <span className="crm-card__time">{ago(c.last_activity_at, lang)}</span>
                        </div>
                        <div className="crm-card__foot">
                          <span className="crm-card__meta">
                            {SOURCE_LABEL(c.source, lang)}
                            {c.community_id && commName.get(c.community_id) ? ` · ${commName.get(c.community_id)}` : ""}
                          </span>
                          {Number(c.value) > 0 && <span className="crm-card__value">US${Number(c.value).toFixed(0)}</span>}
                        </div>
                        {(c.tags?.length > 0 || t) && (
                          <div className="crm-card__tags">
                            {t && <span className={`crm-chip ${overdue ? "crm-chip--warn" : ""}`}>⏰ {new Date(t.due_at).toLocaleDateString(lang === "en" ? "en-US" : "es-CO", { day: "numeric", month: "short" })}</span>}
                            {c.tags?.slice(0, 3).map((x) => (
                              <span key={x} className="crm-chip">
                                #{x}
                              </span>
                            ))}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
          <button type="button" className="crm-add-col" onClick={() => setEditingStages(true)} title={tL(lang, "Agregar etapa", "Add stage")} aria-label={tL(lang, "Agregar etapa", "Add stage")}>
            +
          </button>
        </div>
      )}

      {!loading && contacts.length === 0 && (
        <p className="px-6 mt-2 text-white/50 text-sm">
          {tL(lang, "Todavía no hay contactos. Cuando alguien entre a tu comunidad, compre o escriba al chat, aparecerá aquí.", "No contacts yet. When someone joins your community, buys or writes in the chat, they'll show up here.")}
        </p>
      )}

      {adding && (
        <div className="crm-modal" role="dialog" aria-label={tL(lang, "Agregar contacto", "Add contact")} onClick={() => setAdding(false)}>
          <form
            className="crm-modal__box"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              addContact();
            }}
          >
            <h2 className="font-display text-xl font-bold mb-3">{tL(lang, "Agregar contacto", "Add contact")}</h2>
            <input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={tL(lang, "Nombre", "Name")} aria-label={tL(lang, "Nombre", "Name")} className="crm-input w-full" />
            <div className="flex justify-end gap-2 mt-4">
              <button type="button" onClick={() => setAdding(false)} className="crm-btn">
                {tL(lang, "Cancelar", "Cancel")}
              </button>
              <button type="submit" disabled={!newName.trim()} className="crm-btn crm-btn--main">
                {tL(lang, "Agregar", "Add")}
              </button>
            </div>
          </form>
        </div>
      )}

      {editingStages && (
        <CrmStagesEditor
          lang={lang}
          userId={user?.id}
          stages={stages}
          counts={new Map(stages.map((s) => [s.id, contacts.filter((c) => c.stage_id === s.id).length]))}
          onClose={() => setEditingStages(false)}
          onChanged={(next) => setStages(next)}
          say={say}
        />
      )}

      {open && (
        <CrmContactPanel
          key={open.id}
          lang={lang}
          userId={user?.id}
          contact={open}
          stages={stages}
          communityName={open.community_id ? commName.get(open.community_id) || null : null}
          onClose={() => setOpenId(null)}
          onMove={(stageId) => moveTo(open.id, stageId)}
          onChange={(patch) => setContacts((l) => l.map((x) => (x.id === open.id ? { ...x, ...patch } : x)))}
          onTasksChanged={load}
          onDeleted={() => {
            setContacts((l) => l.filter((x) => x.id !== open.id));
            setOpenId(null);
          }}
          say={say}
        />
      )}

      {toast && (
        <div className="crm-toast" role="status">
          <span>{toast.text}</span>
          {toast.undo && (
            <button type="button" onClick={toast.undo} className="font-bold underline">
              {tL(lang, "Deshacer", "Undo")}
            </button>
          )}
        </div>
      )}
    </main>
  );
}
