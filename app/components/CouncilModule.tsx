"use client";
import { tL } from "@/lib/languages";
import React from "react";
import Link from "next/link";

export default function CouncilModule({ lang, setIsRescateOpen }: any) {
  return (
    <section className="animate-in fade-in duration-500 space-y-8 pb-20">
      <header>
        <h2 className="font-display text-3xl font-bold text-white">🏛️ {tL(lang, "Consejo", "Council")}</h2>
        <p className="mt-1 text-sm text-gray-400">
          {tL(
            lang,
            "El espacio de los miembros más activos. Aquí se proponen y se votan decisiones de la comunidad.",
            "The space for the most active members. This is where community decisions are proposed and voted on.",
          )}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="flex flex-col rounded-3xl border border-amber-400/25 bg-gradient-to-b from-amber-400/[0.06] to-[#0b0b0f] p-6 md:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-2xl">🤝</div>
          <h3 className="mt-4 font-display text-xl font-bold text-white">{tL(lang, "Pedir ayuda de energía", "Ask for an energy boost")}</h3>
          <p className="mt-1 flex-1 text-sm text-gray-400">
            {tL(
              lang,
              "Si estás empezando o tuviste un tropiezo, explica tu caso y el Consejo vota si te da energía.",
              "If you're just starting or hit a bump, explain your case and the Council votes on giving you energy.",
            )}
          </p>
          <button
            onClick={() => setIsRescateOpen(true)}
            className="mt-6 w-full rounded-xl bg-amber-400 py-3 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            {tL(lang, "Hacer una propuesta", "Make a proposal")}
          </button>
        </div>

        <div className="flex flex-col rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 md:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-2xl">🗳️</div>
          <h3 className="mt-4 font-display text-xl font-bold text-white">{tL(lang, "Votaciones", "Votes")}</h3>
          <p className="mt-1 flex-1 text-sm text-gray-400">
            {tL(lang, "Mira las propuestas abiertas de la comunidad y vota.", "See the community's open proposals and vote.")}
          </p>
          <Link
            href="/governance"
            className="mt-6 block w-full rounded-xl bg-white py-3 text-center text-sm font-semibold text-black transition hover:bg-gray-200"
          >
            {tL(lang, "Ver votaciones", "See votes")}
          </Link>
        </div>
      </div>
    </section>
  );
}
