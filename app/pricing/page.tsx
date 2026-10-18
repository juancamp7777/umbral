"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { translations } from "../lib/languages";

export default function PricingPage() {
  const [lang, setLang] = useState<"es" | "en">("es");
  const t = translations[lang];

  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);
  }, []);

  return (
    <main className="min-h-screen bg-transparent text-white font-sans py-32 px-6 relative overflow-hidden">
      {/* EFECTO DE FONDO: RADIAL GLOW */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-blue-600/5 blur-[120px] rounded-full" />
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        <header className="text-center mb-20 animate-in fade-in slide-in-from-top-4 duration-1000">
          <Link
            href="/"
            className="text-[10px] font-black uppercase tracking-[0.5em] text-blue-500 hover:text-white transition-all mb-8 inline-block italic"
          >
            {lang === "es" ? "← VOLVER AL UMBRAL" : "← BACK TO THRESHOLD"}
          </Link>
          <h1 className="text-6xl md:text-8xl font-black uppercase italic tracking-tighter leading-none mb-6">
            {lang === "es" ? "VALOR DE EXPANSIÓN" : "EXPANSION VALUE"}
          </h1>
          <p className="text-gray-500 text-[10px] font-bold uppercase tracking-[0.4em] italic">
            {lang === "es"
              ? "Protocolos de acceso al búnker digital"
              : "Access protocols for the digital bunker"}
          </p>
        </header>

        <div className="grid grid-cols-1 md:flex justify-center gap-8">
          {/* TARJETA DE PRECIO ÚNICA (ESTILO BRUTALISTA) */}
          <section className="group relative p-[1px] rounded-[50px] bg-gradient-to-b from-white/10 to-transparent max-w-md w-full transition-all duration-700 hover:scale-[1.02]">
            <div className="bg-[#0a0a0a] p-12 rounded-[49px] border border-white/5 relative overflow-hidden">
              {/* Badge de Sincronía */}
              <div className="absolute top-8 right-8">
                <span className="text-[8px] font-black bg-blue-600 px-3 py-1 rounded-full uppercase tracking-widest animate-pulse">
                  LIVE
                </span>
              </div>

              <div className="mb-10">
                <h3 className="text-blue-500 font-black text-xs uppercase tracking-[0.4em] mb-2 italic">
                  {lang === "es" ? "Acceso de Nodo" : "Node Access"}
                </h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-6xl font-black italic tracking-tighter">
                    $29
                  </span>
                  <span className="text-gray-600 font-black text-xl italic uppercase">
                    USD
                  </span>
                </div>
                <p className="text-gray-500 text-[9px] font-bold uppercase tracking-widest mt-2">
                  {lang === "es"
                    ? "Pago único de sincronización"
                    : "One-time synchronization fee"}
                </p>
              </div>

              <ul className="space-y-4 mb-12">
                {[
                  lang === "es"
                    ? "Acceso Vitalicio al Arsenal"
                    : "Lifetime Access to the Arsenal",
                  lang === "es"
                    ? "Protocolos de IA Gemini 2.5 Flash"
                    : "Gemini 2.5 Flash AI Protocols",
                  lang === "es"
                    ? "Sincronía de Energía Ilimitada"
                    : "Unlimited Energy Sync",
                  lang === "es"
                    ? "Bóveda de Recursos Privada"
                    : "Private Resource Vault",
                  lang === "es"
                    ? "Gobernanza de Comentarios"
                    : "Comment Governance",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 text-xs italic text-gray-400"
                  >
                    <span className="text-blue-500">◈</span> {item}
                  </li>
                ))}
              </ul>

              <Link
                href="/explore"
                className="block w-full py-5 bg-white text-black text-center rounded-2xl font-black text-[11px] uppercase tracking-[0.3em] hover:bg-blue-600 hover:text-white transition-all shadow-xl shadow-blue-900/10"
              >
                {lang === "es" ? "ADQUIRIR AUTORIDAD" : "GET AUTHORITY"}
              </Link>
            </div>
          </section>
        </div>

        <footer className="mt-20 text-center text-[8px] text-gray-600 font-bold uppercase tracking-[0.3em] italic">
          <p>
            {lang === "es"
              ? "Operado por Nexus Flow · Fundador: Juan Sebastián Campos Malaver"
              : "Operated by Nexus Flow · Founder: Juan Sebastián Campos Malaver"}
          </p>
        </footer>
      </div>
    </main>
  );
}
