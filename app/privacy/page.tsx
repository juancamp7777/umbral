"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { translations } from "../lib/languages";

export default function PrivacyPage() {
  const [lang, setLang] = useState<"es" | "en">("es");
  const t = translations[lang];

  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);
  }, []);

  return (
    <main className="min-h-screen bg-transparent text-white p-6 md:p-20 relative overflow-hidden font-sans selection:bg-blue-600/30">
      {/* --- INFRAESTRUCTURA ATMOSFÉRICA (ESTÉTICA DOMINANTE) --- */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent" />
        <div className="absolute bottom-[-10%] left-[-10%] h-[500px] w-[500px] rounded-full bg-blue-600/5 blur-[150px]" />
      </div>

      <div className="max-w-5xl mx-auto relative z-10">
        {/* --- NAVEGACIÓN DE RETORNO --- */}
        <header className="mb-24 border-l-[6px] border-blue-600 pl-8 animate-in fade-in slide-in-from-left duration-1000">
          <Link
            href="/"
            className="group inline-flex items-center gap-4 mb-8 text-blue-500 hover:text-white transition-all italic"
          >
            <span className="text-xs group-hover:-translate-x-2 transition-transform">
              ←
            </span>
            <span className="text-[11px] font-black uppercase tracking-[0.6em]">
              {lang === "es" ? "VOLVER AL UMBRAL" : "BACK TO THRESHOLD"}
            </span>
          </Link>

          <h1 className="text-7xl md:text-9xl font-black italic uppercase tracking-tighter leading-[0.85] mb-4">
            {t.legalTitlePrivacy}
          </h1>

          <div className="flex items-center gap-4">
            <div className="h-px w-12 bg-blue-600/50" />
            <p className="text-[10px] text-gray-600 font-black uppercase tracking-[0.4em] italic">
              {t.legalUpdate} | PROTOCOL: ENCRYPTED
            </p>
          </div>
        </header>

        {/* --- CONTENIDO BLINDADO (ESTILO COMANDO) --- */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          {/* COLUMNA DE ESTATUS */}
          <aside className="lg:col-span-4 space-y-8">
            <div className="p-8 bg-[#0a0a0a] border border-white/5 rounded-[32px] relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4">
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-ping" />
              </div>
              <p className="text-[9px] font-black text-blue-500 uppercase tracking-[0.3em] mb-4 italic">
                Security Status
              </p>
              <p className="text-xs text-gray-400 font-bold leading-relaxed uppercase tracking-widest">
                {lang === "es"
                  ? "Soberanía de datos activa. No hay almacenamiento de activos financieros en nodos locales."
                  : "Data sovereignty active. No storage of financial assets on local nodes."}
              </p>
            </div>

            <div className="p-8 border border-white/5 rounded-[32px] opacity-40">
              <p className="text-[8px] font-black text-gray-600 uppercase tracking-[0.5em] mb-2 italic">
                Operator
              </p>
              <p className="text-[10px] font-black text-white uppercase italic">
                JUAN SEBASTIAN CAMPOS MALAVER
              </p>
            </div>
          </aside>

          {/* CUERPO DEL MANIFIESTO */}
          <div className="lg:col-span-8 space-y-16">
            <section className="space-y-6">
              <h3 className="text-blue-500 font-black uppercase italic tracking-[0.4em] text-[11px] flex items-center gap-4">
                <span className="w-8 h-px bg-blue-500/30" /> 01. Financial
                Assets
              </h3>
              <p className="text-xl md:text-2xl font-bold text-gray-300 italic tracking-tight leading-snug">
                {lang === "es"
                  ? "Umbral no almacena datos de pago. Todo es procesado por proveedores externos seguros bajo protocolos internacionales."
                  : "Umbral does not store payment data. Everything is processed by secure third-party providers under international protocols."}
              </p>
            </section>

            <section className="space-y-6">
              <h3 className="text-blue-500 font-black uppercase italic tracking-[0.4em] text-[11px] flex items-center gap-4">
                <span className="w-8 h-px bg-blue-500/30" /> 02. Identity Nodes
              </h3>
              <p className="text-xl md:text-2xl font-bold text-gray-300 italic tracking-tight leading-snug">
                {lang === "es"
                  ? "Sus datos solo se usan para la sincronización de identidad vía Supabase y el acceso a la infraestructura soberana."
                  : "Your data is only used for identity synchronization via Supabase and access to the sovereign infrastructure."}
              </p>
            </section>

            {/* BOX DE INTEGRIDAD */}
            <div className="p-12 bg-gradient-to-br from-blue-600/10 to-transparent border border-blue-600/20 rounded-[48px]">
              <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.4em] mb-6 italic text-center">
                Threshold Sovereignty Commitment
              </p>
              <p className="text-sm text-gray-400 font-medium italic text-center leading-relaxed max-w-lg mx-auto uppercase tracking-tighter">
                {lang === "es"
                  ? "Protegemos la integridad de cada nodo en la red. Tu privacidad no es una opción, es la base de nuestra infraestructura."
                  : "We protect the integrity of every node in the network. Your privacy is not an option, it is the foundation of our infrastructure."}
              </p>
            </div>
          </div>
        </div>

        {/* --- FOOTER DE AUTORIDAD --- */}
        <footer className="mt-32 pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8 opacity-40">
          <p className="text-[9px] font-black uppercase tracking-[0.4em] italic">
            © 2026 UMBRAL GLOBAL COMMAND
          </p>
          <div className="flex gap-8">
            <span className="text-[9px] font-black uppercase tracking-[0.4em] italic">
              ENCRYPTED
            </span>
            <span className="text-[9px] font-black uppercase tracking-[0.4em] italic">
              Sovereign Node
            </span>
          </div>
        </footer>
      </div>
    </main>
  );
}
