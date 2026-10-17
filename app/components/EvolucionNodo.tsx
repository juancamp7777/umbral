"use client";
import { useState, useEffect } from "react";

export default function EvolucionNodo() {
  const [isOpen, setIsOpen] = useState(false);
  const [lang, setLang] = useState<"es" | "en">("es");

  // Sincronización con el selector de idioma de tu Header
  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);

    // Escuchar cambios de idioma en tiempo real
    const handleStorage = () => {
      const currentLang = localStorage.getItem("umbral_lang") as "es" | "en";
      if (currentLang) setLang(currentLang);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return (
    <div className="w-full flex flex-col items-center py-12 border-y border-white/5 bg-[#050505]/30">
      {/* TACTICAL TRIGGER */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center gap-6 px-8 py-3 border border-white/10 rounded-full hover:border-red-500/50 transition-all duration-700 bg-black/40 shadow-lg"
      >
        <span
          className={`text-[8px] animate-pulse ${isOpen ? "text-red-500" : "text-blue-500"}`}
        >
          {isOpen ? "●" : "○"}
        </span>
        <span className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400 group-hover:text-white transition-colors">
          {isOpen
            ? lang === "es"
              ? "[ SELLAR BÓVEDA ]"
              : "[ SEAL VAULT ]"
            : lang === "es"
              ? "[ EJECUTAR AUDITORÍA DE NODO ]"
              : "[ EXECUTE NODE AUDIT ]"}
        </span>
      </button>

      {/* CONTENT DEPLOYMENT */}
      <div
        className={`overflow-hidden transition-all duration-1000 ease-in-out ${isOpen ? "max-h-[1500px] opacity-100 mt-20" : "max-h-0 opacity-0"}`}
      >
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-10 px-6">
          {/* ERA 01: THE FORUM (DEPRECATED) */}
          <div className="p-16 border-2 border-gray-900 bg-black/40 rounded-[50px] opacity-30 hover:opacity-50 transition-all group relative">
            <span className="text-[10px] font-black tracking-[0.3em] px-4 py-1.5 border border-gray-800 text-gray-600 rounded-full uppercase mb-12 inline-block">
              {lang === "es" ? "DESFASADO" : "DEPRECATED"}
            </span>
            <h3 className="text-5xl font-black uppercase italic text-gray-500 mb-4 tracking-tighter leading-none">
              {lang === "es" ? "ERA 01: EL FORO" : "ERA 01: THE FORUM"}
            </h3>
            <p className="text-[11px] font-bold text-gray-700 mb-12 uppercase tracking-[0.2em] border-b border-white/5 pb-8 italic">
              {lang === "es"
                ? "Sistemas Pasivos / Redes de Ruido"
                : "Passive Systems / Noise Networks"}
            </p>
            <ul className="space-y-8 text-[15px] font-black text-gray-600 uppercase tracking-tight italic leading-none">
              <li className="flex items-center gap-5">
                <span className="w-2 h-2 border border-gray-800 rounded-full" />
                {lang === "es"
                  ? "SCROLL INFINITO SIN PROPÓSITO"
                  : "PURPOSE-LESS INFINITE SCROLL"}
              </li>
              <li className="flex items-center gap-5">
                <span className="w-2 h-2 border border-gray-800 rounded-full" />
                {lang === "es"
                  ? "RANKING DE BARRAS ESTÁTICAS"
                  : "STATIC BAR RANKING"}
              </li>
              <li className="flex items-center gap-5">
                <span className="w-2 h-2 border border-gray-800 rounded-full" />
                {lang === "es"
                  ? "INFORMACIÓN DISPERSA EN CAOS"
                  : "INFORMATION SCATTERED IN CHAOS"}
              </li>
              <li className="flex items-center gap-5">
                <span className="w-2 h-2 border border-gray-800 rounded-full" />
                {lang === "es"
                  ? "CONSUMO FRÍO DE CONTENIDO"
                  : "COLD CONTENT CONSUMPTION"}
              </li>
            </ul>
          </div>

          {/* ERA 02: UMBRAL (ACTIVE ARSENAL) */}
          <div className="p-16 border-2 border-red-600/40 bg-red-950/5 rounded-[50px] shadow-[0_0_80px_rgba(220,38,38,0.15)] relative overflow-hidden group">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-red-600/10 blur-[100px] pointer-events-none" />

            <div className="flex justify-between items-start mb-12">
              <span className="text-[10px] font-black tracking-[0.3em] px-4 py-1.5 border border-red-600 text-red-500 rounded-full uppercase">
                {lang === "es" ? "ACTIVO" : "ACTIVE"}
              </span>
              <span className="text-3xl animate-pulse text-red-600">⚡</span>
            </div>

            <h3 className="text-5xl font-black uppercase italic text-white mb-4 tracking-tighter leading-none">
              {lang === "es" ? "ERA 02: UMBRAL" : "ERA 02: UMBRAL"}
            </h3>
            <p className="text-[11px] font-bold text-red-500 mb-12 uppercase tracking-[0.2em] border-b border-red-600/20 pb-8 italic">
              {lang === "es"
                ? "Infraestructura de Soberanía"
                : "Sovereignty Infrastructure"}
            </p>
            <ul className="space-y-8 text-[15px] font-black text-white uppercase tracking-tight italic leading-none">
              <li className="flex items-center gap-5 group-hover:translate-x-2 transition-transform duration-500">
                <span className="text-red-600 text-xl">◈</span>
                {lang === "es"
                  ? "ARSENAL OPERATIVO (DEEP WORK)"
                  : "OPERATIONS ARSENAL (DEEP WORK)"}
              </li>
              <li className="flex items-center gap-5 group-hover:translate-x-2 transition-transform duration-500">
                <span className="text-red-600 text-xl">◈</span>
                {lang === "es"
                  ? "IA TÁCTICA (ROADMAPS REALES)"
                  : "TACTICAL AI (REAL ROADMAPS)"}
              </li>
              <li className="flex items-center gap-5 group-hover:translate-x-2 transition-transform duration-500">
                <span className="text-red-600 text-xl">◈</span>
                {lang === "es"
                  ? "BÓVEDA DE RECURSOS ALPHA"
                  : "ALPHA RESOURCE VAULT"}
              </li>
              <li className="flex items-center gap-5 group-hover:translate-x-2 transition-transform duration-500">
                <span className="text-red-600 text-xl">◈</span>
                {lang === "es"
                  ? "SINCRONÍA DE ENERGÍA ⚡"
                  : "ENERGY SYNCHRONY ⚡"}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-20 text-center opacity-20">
          <p className="text-[8px] font-mono text-white tracking-[1.5em] uppercase italic">
            {lang === "es"
              ? "LA SOBERANÍA TÉCNICA NO ES NEGOCIABLE"
              : "TECHNICAL SOVEREIGNTY IS NOT NEGOTIABLE"}
          </p>
        </div>
      </div>
    </div>
  );
}
