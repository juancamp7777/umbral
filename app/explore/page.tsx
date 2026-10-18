"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { translations } from "../lib/languages";
import LiquidProtocol from "@/components/LiquidProtocol"; // Asegúrate de que el archivo exista

import GlobalTelemetryMap from "@/components/GlobalTelemetryMap";
import { useTenant } from "@/context/TenantContext";
import { WHITE_LABEL } from "@/lib/config";
import { MASTER_TENANT_ID } from "@/lib/tenant-constants";

export default function ExplorePage() {
  const [communities, setCommunities] = useState<any[]>([]);
  const [userEnergy, setUserEnergy] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [revealLaw, setRevealLaw] = useState(false);
  // --- LÓGICA DE IDIOMA ---
  const [lang, setLang] = useState<"es" | "en">("es");
  const t = translations[lang];
  const tenant = useTenant(); // 🏷️ WHITE-LABEL

  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);
  }, []);

  // --- CARGA DE COMUNIDADES ---
  useEffect(() => {
    async function loadCommunities() {
      try {
        setLoading(true);
        // 🏷️ WHITE-LABEL: en el dominio de un tenant, listar SOLO sus comunidades.
        // El maestro (umbral.network) ve TODO → encender el flag no afecta al sitio.
        let q = supabase.from("community_stats").select("*");
        if (WHITE_LABEL && tenant && tenant.id !== MASTER_TENANT_ID) {
          q = q.eq("tenant_id", tenant.id);
        }
        const { data, error } = await q;
        if (error) {
          setErrorMsg(error.message);
        } else {
          setCommunities(data || []);
        }
      } catch (err: any) {
        setErrorMsg(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadCommunities();
  }, []);

  // ⚡ PEGA SOLO EL EFECTO AQUÍ (YA TIENES EL STATE ARRIBA)
  useEffect(() => {
    async function getVaultEnergy() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: vaultData } = await supabase
          .from("vault")
          .select("energy")
          .eq("user_id", user.id)
          .maybeSingle();
        if (vaultData) setUserEnergy(Number(vaultData.energy));
      }
    }
    getVaultEnergy();
  }, []);

  if (loading)
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center text-blue-500 font-black animate-pulse uppercase tracking-[1em] text-[10px]">
        {t.syncing}
      </div>
    );

  return (
    <main className="min-h-screen bg-transparent text-white pt-32 pb-20 px-6 font-sans">
      <div className="max-w-7xl mx-auto">
        {/* --- HEADER --- */}
        <header className="mb-16 flex flex-col md:flex-row justify-between items-end gap-8 border-l-2 border-blue-600 pl-8">
          <div className="space-y-2">
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter italic uppercase leading-none">
              {t.explore}
            </h1>
            <p className="text-gray-500 text-[10px] uppercase tracking-[0.5em] font-bold">
              {t.directory}
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-4 items-center">
            {/* HERRAMIENTA EXCLUSIVA MORADA */}
            <LiquidProtocol t={t} />

            <button
              onClick={() => setShowGuide(!showGuide)}
              className="group flex items-center gap-4 bg-[#140b24] border border-blue-500/40 px-6 py-4 rounded-2xl hover:bg-blue-600 transition-all duration-500 shadow-lg"
            >
              <span className="text-xl group-hover:rotate-12 transition-transform">
                ⚡
              </span>
              <div className="text-left">
                <p className="text-[10px] font-black uppercase tracking-widest text-white">
                  {t.howToUse}
                </p>
                <p className="text-[8px] font-bold text-blue-400 group-hover:text-white uppercase opacity-60">
                  {lang === "es"
                    ? "Guía de inicio rápido"
                    : "Quick start guide"}
                </p>
              </div>
            </button>
          </div>
        </header>

        {/* 📡 INYECCIÓN TÁCTICA: MAPA DE TELEMETRÍA GLOBAL */}
        <section className="mb-20 animate-in fade-in slide-in-from-bottom-6 duration-1000">
          <GlobalTelemetryMap lang={lang} />
        </section>
        {/* --- GUÍA VISUAL RÁPIDA (INTEGRA TODA TU LÓGICA ANTERIOR) --- */}
        {showGuide && (
          <div className="mb-16 animate-in fade-in slide-in-from-top-4 duration-700">
            <div className="bg-[#0a0a0a] border border-blue-500/30 rounded-[40px] p-10 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[100px] -z-10" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                <div className="space-y-4">
                  <div className="text-4xl">🔎</div>
                  <h4 className="text-xs font-black uppercase tracking-widest text-blue-500 italic">
                    {t.guideStep1}
                  </h4>
                  <p className="text-[10px] text-gray-500 font-bold leading-relaxed uppercase tracking-wider">
                    {t.guideStep1Desc}
                  </p>
                </div>
                <div className="space-y-4">
                  <div className="text-4xl">⚡</div>
                  <h4 className="text-xs font-black uppercase tracking-widest text-blue-500 italic">
                    {t.guideStep2}
                  </h4>
                  <p className="text-[10px] text-gray-500 font-bold leading-relaxed uppercase tracking-wider">
                    {t.guideStep2Desc}
                  </p>
                </div>
                <div className="space-y-4">
                  <div className="text-4xl">🔓</div>
                  <h4 className="text-xs font-black uppercase tracking-widest text-blue-500 italic">
                    {t.guideStep3}
                  </h4>
                  <p className="text-[10px] text-gray-500 font-bold leading-relaxed uppercase tracking-wider">
                    {t.guideStep3Desc}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="mt-10 w-full py-3 bg-white/5 hover:bg-white/10 text-[8px] font-black uppercase tracking-[0.5em] text-gray-400 rounded-xl transition-all"
              >
                {t.closeGuide}
              </button>
            </div>
          </div>
        )}

        {/* --- ALERTAS DE ERROR --- */}
        {errorMsg && (
          <div className="mb-8 bg-red-500/5 border border-red-500/20 p-4 rounded-2xl text-red-500 text-[10px] font-mono uppercase tracking-widest">
            {t.error} {errorMsg}
          </div>
        )}
        {/* --- SENSOR DE LEY DE RED (MODO SIGILO) --- */}
        <div className="mb-16 flex flex-col items-center">
          <button
            onClick={() => setRevealLaw(!revealLaw)}
            className="group flex flex-col items-center gap-2 opacity-70 hover:opacity-100 transition-all duration-[1000ms]"
          >
            <p className="text-[8px] font-[1000] uppercase tracking-[0.8em] italic text-blue-400 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)] group-hover:drop-shadow-[0_0_10px_rgba(168,85,247,0.8)] transition-all">
              {revealLaw
                ? lang === "es"
                  ? "Cerrar Arquitectura"
                  : "Close Architecture"
                : lang === "es"
                  ? "Descifrar Ley de Red"
                  : "Decrypt Network Law"}
            </p>
            <div className="flex items-center gap-2">
              <span className="h-[0.5px] w-8 bg-gradient-to-r from-transparent to-blue-600/50"></span>
              <span className="text-[6px] animate-pulse">◈</span>
              <span className="h-[0.5px] w-8 bg-gradient-to-l from-transparent to-blue-600/50"></span>
            </div>
          </button>

          {/* --- ESTRUCTURA ALPHA (REVELADA) --- */}
          {/* --- ESTRUCTURA ALPHA (REVELADA E INTELIGENTE) --- */}
          {revealLaw && (
            <div className="mt-12 w-full animate-in fade-in zoom-in-95 duration-700">
              <div className="bg-[#050505] border border-white/[0.03] rounded-[40px] overflow-hidden backdrop-blur-3xl shadow-[inset_0_0_40px_rgba(0,0,0,0.8)]">
                <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.03]">
                  {/* LEY I: BROADCASTER (1,000⚡) */}
                  <div
                    className={`p-12 transition-all duration-1000 ${userEnergy >= 1000 ? "bg-blue-600/[0.05] border-l-4 border-blue-500 opacity-100" : "opacity-40 grayscale"}`}
                  >
                    <div className="flex items-center gap-3 mb-6">
                      <span className="text-xl">📡</span>
                      <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest italic">
                        1,000 ⚡ — Nivel I {userEnergy >= 1000 && "✓"}
                      </p>
                    </div>
                    <h4 className="text-xs font-[1000] text-white uppercase italic mb-3 tracking-tighter">
                      Broadcaster
                    </h4>
                    <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest leading-relaxed">
                      {lang === "es"
                        ? "Autoridad para emitir señales de alta frecuencia a toda la red."
                        : "Authority to emit high-frequency signals to the entire network."}
                    </p>
                  </div>

                  {/* LEY II: PRIVATE ORACLE (5,000⚡) - ¡ESTO SE ENCENDERÁ PARA TI! */}
                  <div
                    className={`p-12 transition-all duration-1000 ${userEnergy >= 5000 ? "bg-purple-600/[0.08] border-l-4 border-purple-500 shadow-[inset_0_0_50px_rgba(168,85,247,0.1)] opacity-100" : "opacity-40 grayscale"}`}
                  >
                    <div className="flex items-center gap-3 mb-6">
                      <span
                        className={`text-xl ${userEnergy >= 5000 ? "animate-pulse" : ""}`}
                      >
                        🧠
                      </span>
                      <p className="text-[9px] font-black text-purple-500 uppercase tracking-widest italic">
                        5,000 ⚡ — Nivel II {userEnergy >= 5000 && "✓ ACTIVO"}
                      </p>
                    </div>
                    <h4 className="text-xs font-[1000] text-white uppercase italic mb-3 tracking-tighter">
                      Private Oracle
                    </h4>
                    <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest leading-relaxed">
                      {lang === "es"
                        ? "Sincronía neuronal: El Oráculo aprende de tu conocimiento privado."
                        : "Neural synchrony: The Oracle learns from your private knowledge."}
                    </p>
                  </div>

                  {/* LEY III: FISCAL SOVEREIGNTY (10,000⚡) */}
                  <div
                    className={`p-12 transition-all duration-1000 ${userEnergy >= 10000 ? "bg-emerald-600/[0.05] border-l-4 border-emerald-500 opacity-100" : "opacity-40 grayscale"}`}
                  >
                    <div className="flex items-center gap-3 mb-6">
                      <span className="text-xl">🛡️</span>
                      <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest italic">
                        10,000 ⚡ — Nivel III {userEnergy >= 10000 && "✓"}
                      </p>
                    </div>
                    <h4 className="text-xs font-[1000] text-white uppercase italic mb-3 tracking-tighter">
                      Fiscal Sovereignty
                    </h4>
                    <p className="text-[9px] text-gray-600 font-bold uppercase tracking-widest leading-relaxed">
                      {lang === "es"
                        ? "Optimización de capital: Reducción permanente de peaje al 3%."
                        : "Capital optimization: Permanent toll reduction to 3%."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* --- GRID DE COMUNIDADES --- */}
        {communities.length === 0 ? (
          <div className="bg-white/[0.02] border border-dashed border-white/10 rounded-[40px] p-24 text-center">
            <p className="text-gray-600 text-[10px] mb-8 uppercase tracking-[0.4em] font-black">
              {t.noResults}
            </p>
            <Link
              href="/creator/new-community"
              className="bg-white text-black px-10 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-blue-600 hover:text-white transition-all shadow-xl shadow-white/5"
            >
              {t.foundFirst}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {communities.map((c) => (
              <Link
                href={`/${c.slug}`}
                key={c.id}
                className="group relative bg-[#0a0a0a] border border-white/5 rounded-[24px] p-6 hover:border-blue-500/50 transition-all duration-500 flex flex-col justify-between overflow-hidden"
              >
                <div className="absolute -inset-px bg-gradient-to-br from-blue-600/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-6">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-900 flex items-center justify-center text-lg font-black shadow-lg group-hover:scale-110 transition-transform duration-500 text-white">
                      {c.title ? c.title[0] : "U"}
                    </div>
                    {c.is_premium && (
                      <span className="text-[8px] font-black bg-blue-600/20 text-blue-400 border border-blue-600/30 px-3 py-1 rounded-full uppercase tracking-[0.2em] backdrop-blur-md">
                        {t.premium}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-black group-hover:text-blue-400 transition-colors uppercase italic tracking-tighter leading-tight">
                    {c.title || "Umbral Anónimo"}
                  </h3>
                  {/* --- SIGNOS VITALES CON NÚMEROS REALES --- */}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <div className="px-2 py-1 bg-white/5 border border-white/10 rounded-lg flex items-center gap-1.5 hover:border-purple-500/50 transition-colors">
                      <div className="w-1 h-1 rounded-full bg-purple-500 animate-pulse" />
                      <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest">
                        {c.resource_count || 0} {t.resources}
                      </span>
                    </div>
                    <div className="px-2 py-1 bg-white/5 border border-white/10 rounded-lg flex items-center gap-1.5 hover:border-blue-500/50 transition-colors">
                      <div className="w-1 h-1 rounded-full bg-blue-400" />
                      <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest">
                        {c.post_count || 0} {t.feed}
                      </span>
                    </div>
                  </div>

                  <p className="text-gray-500 text-[10px] line-clamp-2 mt-4 font-bold uppercase tracking-widest leading-relaxed opacity-60 group-hover:opacity-100 transition-opacity">
                    {c.description ||
                      (lang === "es"
                        ? "Iniciando protocolos..."
                        : "Initiating protocols...")}
                  </p>
                </div>

                <div className="relative z-10 mt-8 pt-4 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[8px] font-black text-gray-600 uppercase tracking-[0.3em]">
                    {t.details}
                  </span>
                  <span className="text-blue-500 text-xs group-hover:translate-x-1 transition-transform">
                    →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
