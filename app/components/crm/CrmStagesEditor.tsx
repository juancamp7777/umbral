"use client";

import { useState } from "react";
import { tL } from "@/lib/languages";
import { supabase } from "@/lib/supabaseClient";
import { type Stage, STAGE_COLORS } from "./crm-types";

/** Editar las etapas del embudo: renombrar, color, orden, agregar y quitar (solo si está vacía). Se guarda al instante. */
export default function CrmStagesEditor({
  lang,
  userId,
  stages,
  counts,
  onClose,
  onChanged,
  say,
}: {
  lang: string;
  userId: string;
  stages: Stage[];
  counts: Map<string, number>;
  onClose: () => void;
  onChanged: (s: Stage[]) => void;
  say: (t: string) => void;
}) {
  const [list, setList] = useState<Stage[]>(stages);
  const [name, setName] = useState("");

  const commit = (next: Stage[]) => {
    setList(next);
    onChanged(next);
  };

  const patch = async (id: string, p: Partial<Stage>) => {
    commit(list.map((s) => (s.id === id ? { ...s, ...p } : s)));
    const { error } = await supabase.from("crm_stages").update(p).eq("id", id);
    if (error) say(tL(lang, "No se pudo guardar. Inténtalo de nuevo.", "Couldn't save. Try again."));
  };

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    const withPos = next.map((s, k) => ({ ...s, position: k }));
    commit(withPos);
    await Promise.all(withPos.map((s) => supabase.from("crm_stages").update({ position: s.position }).eq("id", s.id)));
  };

  const add = async () => {
    const n = name.trim().slice(0, 40);
    if (!n) return;
    const { data, error } = await supabase
      .from("crm_stages")
      .insert({ owner_id: userId, name: n, color: STAGE_COLORS[list.length % STAGE_COLORS.length], position: list.length, kind: "custom" })
      .select("*")
      .single();
    if (error || !data) return say(tL(lang, "No se pudo agregar la etapa.", "Couldn't add the stage."));
    commit([...list, data as Stage]);
    setName("");
  };

  const remove = async (s: Stage) => {
    if ((counts.get(s.id) || 0) > 0) return say(tL(lang, "Mueve primero a las personas de esta etapa.", "Move the people in this stage first."));
    if (!window.confirm(tL(lang, `¿Quitar la etapa "${s.name}"?`, `Remove the "${s.name}" stage?`))) return;
    const { error } = await supabase.from("crm_stages").delete().eq("id", s.id);
    if (error) return say(tL(lang, "No se pudo quitar la etapa.", "Couldn't remove the stage."));
    commit(list.filter((x) => x.id !== s.id));
  };

  return (
    <div className="crm-modal" role="dialog" aria-label={tL(lang, "Editar etapas", "Edit stages")} onClick={onClose}>
      <div className="crm-modal__box max-w-lg" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display text-xl font-bold">{tL(lang, "Etapas del embudo", "Funnel stages")}</h2>
        <p className="text-white/55 text-sm mb-4">{tL(lang, "Los cambios se guardan solos.", "Changes save automatically.")}</p>
        <ul className="space-y-2">
          {list.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <div className="flex flex-col">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={tL(lang, "Subir", "Move up")} className="crm-icon">
                  ▲
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label={tL(lang, "Bajar", "Move down")} className="crm-icon">
                  ▼
                </button>
              </div>
              <div className="flex gap-1">
                {STAGE_COLORS.slice(0, 6).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => patch(s.id, { color: c })}
                    aria-label={tL(lang, "Color", "Color")}
                    className={`w-4 h-4 rounded-full ${s.color === c ? "ring-2 ring-white" : ""}`}
                    style={{ background: c }}
                  />
                ))}
              </div>
              <input
                defaultValue={s.name}
                maxLength={40}
                onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== s.name && patch(s.id, { name: e.target.value.trim() })}
                aria-label={tL(lang, "Nombre de la etapa", "Stage name")}
                className="crm-input flex-1"
              />
              <span className="text-[12px] text-white/45 w-6 text-right">{counts.get(s.id) || 0}</span>
              <button type="button" onClick={() => remove(s)} aria-label={tL(lang, "Quitar etapa", "Remove stage")} className="crm-icon text-red-300">
                ✕
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2 mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={tL(lang, "Nueva etapa, por ejemplo: Llamada agendada", "New stage, for example: Call booked")} aria-label={tL(lang, "Nueva etapa", "New stage")} className="crm-input flex-1" />
          <button type="submit" disabled={!name.trim()} className="crm-btn crm-btn--main">
            {tL(lang, "Agregar", "Add")}
          </button>
        </form>
        <div className="flex justify-end mt-4">
          <button type="button" onClick={onClose} className="crm-btn">
            {tL(lang, "Listo", "Done")}
          </button>
        </div>
      </div>
    </div>
  );
}
