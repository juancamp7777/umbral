"use client";
import { useLang } from "@/context/LanguageContext";
import Link from "next/link";
import SuperiorityCursor from "@/components/SuperiorityCursor";
import { motion } from "framer-motion"; // ⚡ Única adición necesaria

export default function SuperiorityPage() {
  const { t, lang } = useLang(); // <--- Aquí inyectamos 'lang'

  // Mapeo explícito para evitar errores de tipos en las keys
  const reasons = [
    { title: t.supReason1Title, desc: t.supReason1Desc },
    { title: t.supReason2Title, desc: t.supReason2Desc },
    { title: t.supReason3Title, desc: t.supReason3Desc },
  ];

  return (
    <main className="min-h-screen bg-transparent text-white overflow-hidden relative font-sans">
      {/* EFECTO DE FONDO: RUIDO DIGITAL */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://media.giphy.com/media/oEI9uWUicG3II/giphy.gif')] bg-cover" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-24">
        {/* HEADER AGRESIVO */}
        <header className="text-center mb-32">
          <h1 className="text-[12vw] md:text-[9vw] font-[900] italic uppercase leading-[0.8] tracking-tighter animate-pulse">
            {t.supTitle}
          </h1>
          <p className="text-blue-500 font-black tracking-[0.6em] mt-12 text-xs md:text-lg uppercase">
            {t.supSub}
          </p>
        </header>

        {/* GRILLA DE RAZONES */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-16 mb-40">
          {reasons.map((reason, i) => (
            <motion.div
              key={i}
              whileHover={{
                scale: 1.02,
                x: 10,
                borderColor: "#9333ea",
              }}
              transition={{ type: "spring", stiffness: 400, damping: 10 }}
              className="group border-l border-white/10 pl-8 py-10 hover:border-blue-600 transition-all duration-500"
            >
              <motion.span
                whileHover={{ color: "rgba(147,51,234, 0.4)" }}
                className="text-7xl font-black text-white/5 group-hover:text-blue-600/20 transition-all"
              >
                0{i + 1}
              </motion.span>
              <h3 className="text-2xl font-black uppercase italic mt-4 tracking-tight">
                {reason.title}
              </h3>
              <p className="text-gray-500 font-bold mt-6 leading-relaxed uppercase text-[10px] tracking-[0.2em]">
                {reason.desc}
              </p>
            </motion.div>
          ))}
        </div>

        <div className="mb-40 text-center opacity-40 hover:opacity-100 transition-opacity">
          <p className="text-[10px] font-mono tracking-[0.8em] uppercase mb-8">
            {lang === "es"
              ? "Extinction Timeline // Evolución de Red"
              : "Extinction Timeline // Network Evolution"}
          </p>
          <div className="flex flex-col md:flex-row justify-between items-center gap-8 max-w-3xl mx-auto">
            <div className="flex flex-col items-center">
              <span className="text-gray-600 line-through text-xs font-bold uppercase">
                Web 2.0 (Social)
              </span>
              <span className="text-[10px] text-gray-800 uppercase mt-2 italic">
                {lang === "es" ? "Obsoleto" : "Obsolete"}
              </span>
            </div>
            <div className="w-px h-8 md:w-20 md:h-px bg-white/10" />
            <div className="flex flex-col items-center">
              <span className="text-blue-400 text-xs font-bold uppercase tracking-widest">
                Umbral OS
              </span>
              <span className="text-[10px] text-blue-500 uppercase mt-2 italic">
                {lang === "es" ? "Activo / Dominante" : "Active / Dominant"}
              </span>
            </div>
          </div>
        </div>

        {/* CTA FINAL: RECLAMAR PODER */}
        <section
          id="superiority-cta"
          className="bg-blue-600 p-12 md:p-24 rounded-[40px] md:rounded-[80px] text-black text-center transform -rotate-1 hover:rotate-0 transition-all duration-700 cursor-none shadow-[0_0_100px_rgba(147,51,234,0.4)]"
        >
          <h2 className="text-4xl md:text-7xl font-[1000] uppercase italic tracking-tighter leading-none mb-12">
            {lang === "es" ? (
              <>
                Ellos son el pasado. <br /> Tú eres el Umbral.
              </>
            ) : (
              <>
                They are the past. <br /> You are the Threshold.
              </>
            )}
          </h2>

          <Link
            href="/register"
            className="inline-block bg-black text-white px-10 py-5 md:px-16 md:py-8 rounded-full font-black uppercase text-xs md:text-sm tracking-[0.4em] hover:bg-white hover:text-black hover:scale-105 transition-all active:scale-95"
          >
            {lang === "es" ? "RECLAMAR PODER" : "CLAIM POWER"}
          </Link>
        </section>
      </div>

      {/* DECORACIÓN BRUTALISTA */}
      <div className="absolute bottom-10 left-10 text-[10px] font-mono text-white/10 hidden md:block uppercase tracking-[0.5em]">
        Status: Superiority Established // System: Umbral OS
      </div>
      {/* ⚡ INYECCIÓN DE CURSOR: Renderizado fuera del flujo principal */}
      <SuperiorityCursor />
    </main>
  );
}
