"use client";
import React from "react";
import { tL } from "@/lib/languages";
import { type CaptionLine, captionIn } from "./useCaptions";
import { liveLang } from "./langs";
import { Avatar } from "./ui";

/**
 * 💬 Subtítulos sobre el escenario: la frase en MI idioma en grande y, si se tradujo, el original
 * en pequeño debajo (como un intérprete). Muestra quién habla y de qué idioma viene.
 */
export function CaptionsOverlay({
  lines,
  listen,
  lang,
  showOriginal,
  size,
  interpreting,
}: {
  lines: CaptionLine[];
  listen: string;
  lang: string;
  showOriginal: boolean;
  size: "s" | "m" | "l";
  interpreting: string | null;
}) {
  const visible = lines.slice(-2);
  if (!visible.length && !interpreting) return null;
  const text = size === "l" ? "text-[22px] md:text-[26px]" : size === "s" ? "text-[14px] md:text-[15px]" : "text-[17px] md:text-[20px]";
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3" aria-live="polite" data-lk-captions>
      {interpreting && (
        <div className="flex items-center gap-2 rounded-full bg-blue-600/90 px-3 py-1.5 text-[12px] font-semibold text-white shadow-lg">
          <span className="flex h-3 items-end gap-[2px]" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="w-[3px] rounded-full bg-white" style={{ height: "100%", animation: `lkbars 0.9s ${i * 0.12}s ease-in-out infinite` }} />
            ))}
          </span>
          {tL(lang, "Voz traducida: {n}", "Translated voice: {n}").replace("{n}", interpreting)}
        </div>
      )}
      {visible.length > 0 && (
        <div className="w-full max-w-3xl divide-y divide-white/[0.07] rounded-2xl bg-black/75 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10 backdrop-blur-md">
          {visible.map((l) => {
            const c = captionIn(l, listen);
            const from = liveLang(l.lang);
            const to = liveLang(listen);
            return (
              <div key={l.id} className="px-4 py-2.5">
                <div className="mb-0.5 flex items-center gap-2 text-[12px] text-white/60">
                  <Avatar id={l.who} name={l.name} size={18} />
                  <span className="font-semibold text-white/85">{l.self ? tL(lang, "Tú", "You") : l.name}</span>
                  <span className="text-white/35">
                    {from.flag}
                    {c.translated ? ` → ${to.flag}` : ""}
                  </span>
                  {!l.fin && <span className="ml-auto h-1.5 w-1.5 animate-pulse rounded-full bg-blue-400" />}
                  {c.translated && <span className="ml-auto rounded-full bg-blue-500/20 px-2 py-0.5 text-[10px] font-semibold text-blue-200">IA</span>}
                </div>
                <p className={`${text} font-semibold leading-snug ${l.fin ? "text-white" : "text-white/75"}`}>{c.main}</p>
                {showOriginal && c.original && <p className="mt-0.5 text-[13px] leading-snug text-white/45">{c.original}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
