"use client";
import React, { useMemo, useState } from "react";
import { Download, Loader2, Search, Sparkles, SendHorizontal } from "lucide-react";
import { tL } from "@/lib/languages";
import { type CaptionLine, captionIn } from "./useCaptions";
import { liveApi } from "./api";

/**
 * 🧠 IA de la clase: "Ponerme al día" (resumen de lo que va), preguntas sobre lo que se dijo y la
 * transcripción completa en mi idioma (con buscador y descarga).
 */
export function InsightsPanel({
  roomName,
  lang,
  listen,
  transcript,
  version,
  title,
}: {
  roomName: string;
  lang: string;
  listen: string;
  transcript: React.MutableRefObject<CaptionLine[]>;
  version: number;
  title: string;
}) {
  const [tab, setTab] = useState<"ai" | "text">("ai");
  const [busy, setBusy] = useState<"recap" | "ask" | null>(null);
  const [answer, setAnswer] = useState<{ q?: string; text: string } | null>(null);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [query, setQuery] = useState("");

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lines = useMemo(() => transcript.current.slice(), [version, transcript]);

  const run = async (mode: "recap" | "ask") => {
    if (busy) return;
    setError("");
    const q = question.trim();
    if (mode === "ask" && !q) return;
    setBusy(mode);
    const res = await liveApi<{ text: string }>("summary", {
      room: roomName,
      mode,
      lang: listen,
      question: q,
      transcript: lines.map((l) => ({ name: l.name, text: l.text })),
    });
    setBusy(null);
    if (res.ok && res.data?.text) {
      setAnswer({ q: mode === "ask" ? q : undefined, text: res.data.text });
      if (mode === "ask") setQuestion("");
      return;
    }
    const code = res.data?.error;
    setError(
      code === "SIN_TRANSCRIPCION"
        ? tL(lang, "Todavía no se ha dicho lo suficiente. Cuando haya subtítulos, la IA podrá resumir.", "Not enough has been said yet. Once there are captions, the AI can summarize.")
        : code === "DEMASIADO_RAPIDO"
          ? tL(lang, "Espera unos minutos antes de pedir otro resumen.", "Wait a few minutes before asking for another summary.")
          : tL(lang, "La IA no respondió. Inténtalo de nuevo.", "The AI didn't respond. Try again."),
    );
  };

  const download = () => {
    const rows = lines.map((l) => {
      const c = captionIn(l, listen);
      const time = new Date(l.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      return `[${time}] ${l.name}: ${c.main}${c.original ? `\n           (${c.original})` : ""}`;
    });
    const blob = new Blob([`${title || "Clase en vivo"}\n${new Date().toLocaleString()}\n\n${rows.join("\n")}\n`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transcripcion-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const filtered = query.trim()
    ? lines.filter((l) => {
        const c = captionIn(l, listen);
        const q = query.toLowerCase();
        return c.main.toLowerCase().includes(q) || l.text.toLowerCase().includes(q) || l.name.toLowerCase().includes(q);
      })
    : lines;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex gap-1 border-b border-white/[0.06] p-2">
        {(["ai", "text"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`flex-1 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors ${tab === k ? "bg-white/[0.08] text-white" : "text-white/50 hover:text-white"}`}
          >
            {k === "ai" ? tL(lang, "Asistente IA", "AI assistant") : tL(lang, "Transcripción ({n})", "Transcript ({n})").replace("{n}", String(lines.length))}
          </button>
        ))}
      </div>

      {tab === "ai" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
            <button
              type="button"
              onClick={() => run("recap")}
              disabled={!!busy}
              className="flex w-full items-center gap-3 rounded-2xl bg-gradient-to-br from-blue-600/30 to-blue-900/20 p-4 text-left ring-1 ring-blue-400/30 transition hover:ring-blue-300/60 disabled:opacity-60"
            >
              <span className="rounded-xl bg-blue-500 p-2 text-white">
                {busy === "recap" ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              </span>
              <span>
                <span className="block text-[14px] font-semibold text-white">{tL(lang, "Ponerme al día", "Catch me up")}</span>
                <span className="block text-[12px] leading-snug text-white/55">
                  {tL(lang, "Resumen de lo que va de la clase, en tu idioma.", "A summary of the class so far, in your language.")}
                </span>
              </span>
            </button>
            {error && <p className="rounded-xl bg-red-500/10 p-3 text-[13px] text-red-200">{error}</p>}
            {answer && (
              <div className="rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/[0.08]">
                {answer.q && <p className="mb-2 text-[12px] font-semibold text-blue-200">{answer.q}</p>}
                <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-white/85">{answer.text}</p>
              </div>
            )}
            {!answer && !error && (
              <p className="px-1 text-[12px] leading-relaxed text-white/35">
                {tL(lang, "La IA solo usa lo que se dijo en esta sala. Puedes preguntarle, por ejemplo: «¿qué tarea dejó el profe?»", "The AI only uses what was said in this room. You can ask, for example: \"what homework did the host give?\"")}
              </p>
            )}
          </div>
          <div className="border-t border-white/[0.06] p-3">
            <div className="flex items-center gap-2 rounded-2xl bg-white/[0.05] p-1.5 ring-1 ring-white/[0.08] focus-within:ring-blue-400/50">
              <input
                value={question}
                maxLength={400}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && run("ask")}
                placeholder={tL(lang, "Pregúntale a la IA sobre la clase…", "Ask the AI about the class…")}
                className="min-w-0 flex-1 bg-transparent px-2 py-2.5 text-[14px] text-white placeholder:text-white/30 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => run("ask")}
                disabled={!question.trim() || !!busy}
                className="rounded-xl bg-blue-500 p-2.5 text-white hover:bg-blue-400 disabled:bg-white/[0.06] disabled:text-white/30"
                aria-label={tL(lang, "Preguntar", "Ask")}
              >
                {busy === "ask" ? <Loader2 size={18} className="animate-spin" /> : <SendHorizontal size={18} />}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-2 p-3">
            <div className="flex flex-1 items-center gap-2 rounded-xl bg-white/[0.05] px-3 ring-1 ring-white/[0.08]">
              <Search size={15} className="text-white/35" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tL(lang, "Buscar en lo que se dijo", "Search what was said")}
                className="min-w-0 flex-1 bg-transparent py-2 text-[13px] text-white placeholder:text-white/30 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={download}
              disabled={!lines.length}
              className="rounded-xl bg-white/[0.06] p-2.5 text-white/70 hover:bg-white/[0.1] hover:text-white disabled:opacity-30"
              aria-label={tL(lang, "Descargar transcripción", "Download transcript")}
              title={tL(lang, "Descargar transcripción", "Download transcript")}
            >
              <Download size={16} />
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">
            {!filtered.length && (
              <p className="pt-6 text-center text-[13px] text-white/40">
                {lines.length
                  ? tL(lang, "No hay coincidencias.", "No matches.")
                  : tL(lang, "Aquí aparecerá todo lo que se diga, traducido a tu idioma.", "Everything said will appear here, translated into your language.")}
              </p>
            )}
            {filtered.map((l) => {
              const c = captionIn(l, listen);
              return (
                <div key={l.id}>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[12px] font-semibold text-white/80">{l.name}</span>
                    <span className="text-[11px] text-white/30">{new Date(l.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-white/75">{c.main}</p>
                  {c.original && <p className="text-[12px] leading-relaxed text-white/35">{c.original}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
