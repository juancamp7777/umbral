"use client";
import { tL } from "@/lib/languages";
import React from "react";
import Link from "next/link";
import { P2P_MARKET_ENABLED } from "@/lib/config";

const TOPICS = [
  {
    id: "ventas",
    icon: "💰",
    es: "Vender más",
    en: "Sell more",
    exEs: "Quiero conseguir mis primeros 10 clientes para: ",
    exEn: "I want to get my first 10 customers for: ",
  },
  {
    id: "contenido",
    icon: "📱",
    es: "Crear contenido",
    en: "Create content",
    exEs: "Dame un plan de contenido de 2 semanas para: ",
    exEn: "Give me a 2-week content plan for: ",
  },
  {
    id: "mindset",
    icon: "🧠",
    es: "Enfoque y hábitos",
    en: "Focus and habits",
    exEs: "Me cuesta ser constante con: ",
    exEn: "I struggle to stay consistent with: ",
  },
];

export default function ArsenalModule({
  lang,
  community,
  posts,
  resources,
  HiveMindOracle,
  TacticalArbitrage,
  isOwner,
  isDeepWorkActive,
  setIsDeepWorkActive,
  dwTime,
  syncWorkTime,
  capital,
  setCapital,
  growth,
  setGrowth,
  years,
  userHistory,
  userEnergy,
  selectedProtocol,
  setSelectedProtocol,
  protocolInput,
  setProtocolInput,
  handleUnlockRoadmap,
  roadmapResult,
  isGenerating,
}: any) {
  const money = (n: number) =>
    "US$" + Math.round(n).toLocaleString(lang === "en" ? "en-US" : "es-CO");
  const yrs = Number(years) || 5;
  const future = Number(capital || 0) * Math.pow(1 + Number(growth || 0) / 100, yrs);
  const hh = Math.floor((dwTime || 0) / 3600);
  const mm = Math.floor(((dwTime || 0) % 3600) / 60);
  const ss = (dwTime || 0) % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const topic = TOPICS.find((t) => t.id === selectedProtocol);

  return (
    <section className="animate-in fade-in duration-500 space-y-8 pb-20">
      <header>
        <h2 className="font-display text-3xl font-bold text-white">{tL(lang, "Arsenal", "Arsenal")}</h2>
        <p className="mt-1 text-sm text-gray-400">
          {tL(lang, "Herramientas para avanzar más rápido: IA, enfoque y números.", "Tools to move faster: AI, focus and numbers.")}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <HiveMindOracle lang={lang} posts={posts} userHistory={userHistory} userEnergy={userEnergy} />

        {isOwner && <TacticalArbitrage lang={lang} resources={resources} community={community} />}

        {P2P_MARKET_ENABLED && (
          <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 md:p-8">
            <div>
              <h3 className="font-display text-xl font-bold text-white">{tL(lang, "Mercado de energía", "Energy market")}</h3>
              <p className="mt-1 text-sm text-gray-400">
                {tL(lang, "Compra y vende energía (⚡) con otras personas.", "Buy and sell energy (⚡) with other people.")}
              </p>
            </div>
            <Link href="/market" className="rounded-xl bg-white px-6 py-3 text-sm font-semibold text-black hover:bg-gray-200">
              {tL(lang, "Ir al mercado", "Go to the market")}
            </Link>
          </div>
        )}

        {/* ⏱️ Modo Enfoque */}
        <div
          className={`flex flex-col rounded-3xl border p-6 md:p-8 transition ${
            isDeepWorkActive ? "border-blue-500/50 bg-blue-600/[0.07]" : "border-white/10 bg-[#0b0b0f]"
          }`}
        >
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/5 text-2xl">
              {isDeepWorkActive ? "🌀" : "⏱️"}
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white">{tL(lang, "Modo Enfoque", "Focus Mode")}</h3>
              <p className="mt-1 text-sm text-gray-400">
                {tL(lang, "Trabaja sin distracciones. +1⚡ por minuto, hasta 120 al día.", "Work without distractions. +1⚡ per minute, up to 120 a day.")}
              </p>
            </div>
          </div>
          <p className="my-8 text-center font-display text-6xl font-extrabold tabular-nums text-white" aria-live="polite">
            {pad(hh)}:{pad(mm)}:{pad(ss)}
          </p>
          <button
            onClick={() => {
              if (isDeepWorkActive) syncWorkTime();
              setIsDeepWorkActive(!isDeepWorkActive);
            }}
            className={`mt-auto w-full rounded-xl py-3 text-sm font-semibold transition ${
              isDeepWorkActive ? "bg-red-600 text-white hover:bg-red-500" : "bg-white text-black hover:bg-gray-200"
            }`}
          >
            {isDeepWorkActive ? tL(lang, "Terminar y guardar", "Finish and save") : tL(lang, "Empezar enfoque", "Start focus")}
          </button>
        </div>

        {/* 📈 Calculadora de crecimiento */}
        <div className="flex flex-col rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 md:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400/10 text-2xl">📈</div>
            <div>
              <h3 className="font-display text-xl font-bold text-white">{tL(lang, "Calculadora de crecimiento", "Growth calculator")}</h3>
              <p className="mt-1 text-sm text-gray-400">
                {tL(lang, "Mira cuánto podría crecer tu dinero con interés compuesto.", "See how much your money could grow with compound interest.")}
              </p>
            </div>
          </div>
          <div className="my-6 text-center">
            <p className="text-[13px] text-gray-400">{tL(lang, "En {n} años tendrías", "In {n} years you'd have").replace("{n}", String(yrs))}</p>
            <p className="font-display text-5xl font-extrabold text-amber-300">{money(future)}</p>
          </div>
          <label className="block text-[13px] text-gray-400">
            <span className="flex justify-between">
              <span>{tL(lang, "Inversión inicial", "Starting amount")}</span>
              <span className="font-semibold text-white">{money(capital)}</span>
            </span>
            <input
              type="range"
              min={100}
              max={100000}
              step={100}
              value={capital}
              onChange={(e) => setCapital(Number(e.target.value))}
              className="mt-2 w-full accent-amber-400"
            />
          </label>
          {setGrowth && (
            <label className="mt-4 block text-[13px] text-gray-400">
              <span className="flex justify-between">
                <span>{tL(lang, "Crecimiento por año", "Growth per year")}</span>
                <span className="font-semibold text-white">{growth}%</span>
              </span>
              <input
                type="range"
                min={1}
                max={50}
                step={1}
                value={growth}
                onChange={(e) => setGrowth(Number(e.target.value))}
                className="mt-2 w-full accent-amber-400"
              />
            </label>
          )}
          <p className="mt-4 text-[12px] text-gray-600">
            {tL(lang, "Es solo una estimación, no una promesa de ganancias.", "This is only an estimate, not a promise of returns.")}
          </p>
        </div>
      </div>

      {/* 🗺️ Plan de acción con IA */}
      <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 md:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-500/10 text-2xl">🗺️</div>
          <div>
            <h3 className="font-display text-xl font-bold text-white">{tL(lang, "Plan de acción con IA", "AI action plan")}</h3>
            <p className="mt-1 text-sm text-gray-400">
              {tL(lang, "Elige un tema, cuéntale tu situación y la IA te arma un plan paso a paso.", "Pick a topic, describe your situation and the AI builds a step-by-step plan.")}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {TOPICS.map((t) => {
            const on = selectedProtocol === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedProtocol(t.id);
                  if (!protocolInput?.trim()) setProtocolInput(tL(lang, t.exEs, t.exEn));
                }}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-4 text-left text-sm font-semibold transition ${
                  on ? "border-fuchsia-400/50 bg-fuchsia-500/10 text-white" : "border-white/10 text-gray-300 hover:border-white/20 hover:text-white"
                }`}
              >
                <span className="text-2xl">{t.icon}</span>
                {tL(lang, t.es, t.en)}
              </button>
            );
          })}
        </div>

        {topic && (
          <div className="mt-5 animate-in fade-in duration-300">
            <textarea
              className="w-full rounded-2xl border border-white/10 bg-black/50 p-4 text-[15px] text-white outline-none transition placeholder:text-gray-600 focus:border-fuchsia-400/50"
              placeholder={tL(lang, "Cuéntale tu situación con detalle…", "Describe your situation in detail…")}
              rows={3}
              value={protocolInput}
              onChange={(e) => setProtocolInput(e.target.value)}
            />
            <button
              onClick={handleUnlockRoadmap}
              disabled={isGenerating || !protocolInput?.trim()}
              className="mt-3 w-full rounded-xl bg-fuchsia-600 py-3 text-sm font-semibold text-white transition hover:bg-fuchsia-500 disabled:opacity-50"
            >
              {isGenerating ? tL(lang, "Creando tu plan…", "Building your plan…") : tL(lang, "Crear mi plan · 1 crédito IA", "Build my plan · 1 AI credit")}
            </button>

            {(roadmapResult || isGenerating) && (
              <div className="mt-5 rounded-2xl border border-fuchsia-400/20 bg-fuchsia-500/[0.04] p-5">
                {roadmapResult ? (
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-gray-200">{roadmapResult}</p>
                ) : (
                  <p className="animate-pulse text-sm text-gray-400">{tL(lang, "Pensando tu plan…", "Thinking about your plan…")}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
