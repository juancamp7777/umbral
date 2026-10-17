"use client";

import { useState } from "react";

export default function LiquidProtocol({ t }: { t: any }) {
  const [isOpen, setIsOpen] = useState(false);

  // Detectamos el idioma para los subtítulos internos sin añadir más llaves al diccionario
  const isEs = t.footerTerms === "Términos y Condiciones";

  return (
    <>
      {/* --- BOTÓN NEGRO/MORADO CON EFECTOS DE GRADO MILITAR --- */}
      <button
        onClick={() => setIsOpen(true)}
        className="relative group overflow-hidden px-8 py-4 rounded-2xl bg-[#050505] border border-purple-500/30 transition-all duration-500 hover:border-purple-500 shadow-[0_0_20px_rgba(168,85,247,0.15)] hover:shadow-[0_0_40px_rgba(168,85,247,0.4)] active:scale-95"
      >
        {/* Resplandor de fondo animado */}
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

        {/* Borde brillante interno */}
        <div className="absolute inset-px rounded-2xl bg-gradient-to-b from-purple-500/10 to-transparent pointer-events-none" />

        <div className="relative flex items-center gap-4">
          <div className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500 shadow-[0_0_12px_#a855f7]"></span>
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.4em] text-purple-400 group-hover:text-purple-100 transition-colors">
            {t.liquidProtocolBtn || "Protocolo Líquido"}
          </span>
        </div>
      </button>

      {/* --- MODAL DE CRISTAL OSCURO (OVERLAY) --- */}
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
          <div
            className="relative max-w-xl w-full bg-[#0a0a0a] border border-purple-500/20 p-10 md:p-14 rounded-[48px] shadow-[0_0_60px_rgba(0,0,0,1)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Orbe de luz morada decorativo */}
            <div className="absolute -top-32 -right-32 h-64 w-64 bg-purple-600/10 blur-[100px] rounded-full" />
            <div className="absolute -bottom-32 -left-32 h-64 w-64 bg-blue-600/5 blur-[100px] rounded-full" />

            {/* Título con estilo Umbral */}
            <header className="relative mb-10 border-b border-white/5 pb-8">
              <div className="flex items-center gap-3 mb-4 text-purple-500">
                <div className="w-6 h-1 bg-purple-500 rounded-full" />
                <span className="text-[8px] font-black uppercase tracking-[0.5em]">
                  System.Executive_Order
                </span>
              </div>
              <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-white leading-none">
                {t.liquidTitle}
              </h2>
            </header>

            {/* Contenido Dinámico */}
            <div className="relative space-y-10">
              <section className="group">
                <h4 className="text-purple-400 font-black uppercase text-[10px] tracking-[0.3em] mb-2 flex items-center gap-2">
                  <span className="opacity-40">01.</span>{" "}
                  {isEs ? "Energía = Activo" : "Energy = Asset"}
                </h4>
                <p className="text-sm md:text-base text-gray-400 font-medium leading-relaxed group-hover:text-gray-200 transition-colors">
                  {t.liquidStep1}
                </p>
              </section>

              <section className="group">
                <h4 className="text-purple-400 font-black uppercase text-[10px] tracking-[0.3em] mb-2 flex items-center gap-2">
                  <span className="opacity-40">02.</span>{" "}
                  {isEs ? "Flujo de Autoridad" : "Authority Flow"}
                </h4>
                <p className="text-sm md:text-base text-gray-400 font-medium leading-relaxed group-hover:text-gray-200 transition-colors">
                  {t.liquidStep2}
                </p>
              </section>

              <section className="group">
                <h4 className="text-purple-400 font-black uppercase text-[10px] tracking-[0.3em] mb-2 flex items-center gap-2">
                  <span className="opacity-40">03.</span>{" "}
                  {isEs ? "Mercado del Vacío" : "Void Market"}
                </h4>
                <p className="text-sm md:text-base text-gray-400 font-medium leading-relaxed group-hover:text-gray-200 transition-colors">
                  {t.liquidStep3}
                </p>
              </section>
            </div>

            {/* Botón de Cierre con Glow */}
            <button
              onClick={() => setIsOpen(false)}
              className="mt-12 w-full py-5 bg-purple-600 hover:bg-purple-500 text-white font-black uppercase text-[10px] tracking-[0.5em] rounded-2xl transition-all shadow-[0_0_30px_rgba(168,85,247,0.3)] active:scale-95"
            >
              {t.closeGuide}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
