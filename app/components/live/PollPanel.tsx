"use client";
import React, { useState } from "react";
import { BarChart3, Check, Plus, Timer, Trash2, X } from "lucide-react";
import { tL } from "@/lib/languages";
import { type Poll, pollIn } from "./useHostTools";

export function PollView({
  poll,
  listen,
  lang,
  myVote,
  onVote,
  compact,
  alwaysResults,
}: {
  poll: Poll;
  listen: string;
  lang: string;
  myVote: number | null;
  onVote: (i: number) => void;
  compact?: boolean;
  /** El profe ve los resultados en vivo desde el primer voto. */
  alwaysResults?: boolean;
}) {
  const t = pollIn(poll, listen);
  const showResults = alwaysResults || !poll.open || myVote !== null;
  const votes =
    poll.total === 1
      ? tL(lang, "1 voto", "1 vote")
      : tL(lang, "{n} votos", "{n} votes").replace("{n}", String(poll.total));
  return (
    <div className={compact ? "" : "rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.08]"}>
      <div className="mb-3 flex items-start gap-2">
        <BarChart3 size={16} className="mt-0.5 shrink-0 text-blue-300" />
        <div className="min-w-0">
          <p className="text-[14px] font-semibold leading-snug text-white">{t.q}</p>
          <p className="text-[11px] text-white/40">
            {poll.open ? tL(lang, "Encuesta abierta", "Open poll") : tL(lang, "Encuesta cerrada", "Poll closed")}: {votes}
          </p>
        </div>
      </div>
      <div className="space-y-2">
        {t.opts.map((opt, i) => {
          const pct = poll.total ? Math.round((poll.counts[i] / poll.total) * 100) : 0;
          const mine = myVote === i;
          return (
            <button
              key={i}
              type="button"
              disabled={!poll.open}
              onClick={() => onVote(i)}
              className={`relative w-full overflow-hidden rounded-xl px-3 py-2.5 text-left text-[13px] transition ${
                mine ? "ring-2 ring-blue-400" : "ring-1 ring-white/10 hover:ring-white/25"
              } disabled:cursor-default`}
            >
              {showResults && (
                <span className="absolute inset-y-0 left-0 bg-blue-500/25 transition-[width] duration-500" style={{ width: `${pct}%` }} aria-hidden />
              )}
              <span className="relative flex items-center gap-2">
                {mine && <Check size={14} className="text-blue-300" />}
                <span className="flex-1 text-white">{opt}</span>
                {showResults && <span className="font-semibold text-white/70">{pct}%</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PollPanel({
  poll,
  listen,
  lang,
  amHost,
  myVote,
  onVote,
  onCreate,
  onClose,
  onClear,
  onTimer,
  timerActive,
}: {
  poll: Poll | null;
  listen: string;
  lang: string;
  amHost: boolean;
  myVote: number | null;
  onVote: (i: number) => void;
  onCreate: (q: string, opts: string[]) => void;
  onClose: () => void;
  onClear: () => void;
  onTimer: (minutes: number, label: string) => void;
  timerActive: boolean;
}) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<string[]>(["", ""]);
  const valid = q.trim() && opts.filter((o) => o.trim()).length >= 2;

  return (
    <div className="h-full min-h-0 space-y-4 overflow-y-auto p-4">
      {poll ? (
        <>
          <PollView poll={poll} listen={listen} lang={lang} myVote={myVote} onVote={onVote} alwaysResults={amHost} />
          {amHost && (
            <div className="flex gap-2">
              {poll.open && (
                <button type="button" onClick={onClose} className="flex-1 rounded-xl bg-white/[0.08] px-3 py-2.5 text-[13px] font-semibold text-white hover:bg-white/[0.12]">
                  {tL(lang, "Cerrar votación", "Close voting")}
                </button>
              )}
              <button
                type="button"
                onClick={onClear}
                className="flex items-center justify-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2.5 text-[13px] text-white/70 hover:bg-white/[0.08]"
              >
                <Trash2 size={14} /> {tL(lang, "Quitar", "Remove")}
              </button>
            </div>
          )}
        </>
      ) : (
        !amHost && (
          <div className="pt-8 text-center">
            <BarChart3 size={28} className="mx-auto text-white/20" />
            <p className="mt-3 text-[13px] text-white/45">{tL(lang, "Cuando el profe lance una encuesta, aparecerá aquí.", "When the host starts a poll, it will show up here.")}</p>
          </div>
        )
      )}

      {amHost && (!poll || !poll.open) && (
        <div className="space-y-2 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
          <p className="text-[13px] font-semibold text-white">{tL(lang, "Nueva encuesta", "New poll")}</p>
          <p className="text-[11px] leading-snug text-white/40">{tL(lang, "Se traduce sola al idioma de cada persona.", "It's translated automatically for each person.")}</p>
          <input
            value={q}
            maxLength={300}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tL(lang, "Pregunta", "Question")}
            className="w-full rounded-xl bg-black/40 px-3 py-2.5 text-[13px] text-white ring-1 ring-white/10 placeholder:text-white/30 focus:outline-none focus:ring-blue-400/60"
          />
          {opts.map((o, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={o}
                maxLength={120}
                onChange={(e) => setOpts((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder={tL(lang, "Opción {n}", "Option {n}").replace("{n}", String(i + 1))}
                className="min-w-0 flex-1 rounded-xl bg-black/40 px-3 py-2 text-[13px] text-white ring-1 ring-white/10 placeholder:text-white/30 focus:outline-none focus:ring-blue-400/60"
              />
              {opts.length > 2 && (
                <button
                  type="button"
                  onClick={() => setOpts((prev) => prev.filter((_, j) => j !== i))}
                  className="rounded-xl p-2 text-white/40 hover:bg-white/[0.06] hover:text-white"
                  aria-label={tL(lang, "Quitar opción", "Remove option")}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
          <div className="flex gap-2 pt-1">
            {opts.length < 6 && (
              <button
                type="button"
                onClick={() => setOpts((prev) => [...prev, ""])}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12px] text-white/60 hover:bg-white/[0.06] hover:text-white"
              >
                <Plus size={14} /> {tL(lang, "Agregar opción", "Add option")}
              </button>
            )}
            <button
              type="button"
              disabled={!valid}
              onClick={() => {
                onCreate(q, opts);
                setQ("");
                setOpts(["", ""]);
              }}
              className="ml-auto rounded-xl bg-emerald-500 px-4 py-2 text-[13px] font-semibold text-black hover:bg-emerald-400 disabled:bg-white/[0.06] disabled:text-white/30"
            >
              {tL(lang, "Lanzar encuesta", "Launch poll")}
            </button>
          </div>
        </div>
      )}

      {amHost && (
        <div className="space-y-2 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-white">
            <Timer size={15} className="text-white/50" /> {tL(lang, "Pausa con cuenta regresiva", "Break countdown")}
          </p>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 15].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onTimer(m, tL(lang, "Pausa", "Break"))}
                className="rounded-xl bg-white/[0.06] px-3 py-2 text-[13px] text-white hover:bg-white/[0.12]"
              >
                {m} min
              </button>
            ))}
            {timerActive && (
              <button type="button" onClick={() => onTimer(0, "")} className="rounded-xl px-3 py-2 text-[13px] text-red-300 hover:bg-red-500/10">
                {tL(lang, "Cancelar", "Cancel")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
