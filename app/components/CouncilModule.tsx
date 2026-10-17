"use client";
import React from "react";

export default function CouncilModule({ lang, setIsRescateOpen }: any) {
  return (
    <section className="animate-in fade-in zoom-in duration-700 space-y-12 pb-20 text-center">
      <header className="mb-16">
        <h3 className="text-[12px] font-black uppercase tracking-[1em] text-purple-500 mb-2 italic drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]">
          {lang === "es"
            ? "CÁMARA DEL CONSEJO DE SOMBRAS"
            : "SHADOW COUNCIL CHAMBER"}
        </h3>
        <p className="text-gray-600 text-[9px] font-bold uppercase tracking-widest italic">
          {lang === "es"
            ? "Solo nodos de autoridad certificada"
            : "Certified authority nodes only"}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* 🏛️ MÓDULO: EL BAILOUT FUND */}
        <div className="bg-[#050505] border-2 border-purple-500/30 p-10 rounded-[50px] relative overflow-hidden group">
          <div className="absolute inset-0 bg-purple-600/5 blur-[80px] pointer-events-none" />
          <h4 className="text-xl font-black italic text-white uppercase mb-4 tracking-tighter">
            Bailout Fund ⚡
          </h4>
          <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-8 leading-relaxed">
            {lang === "es"
              ? "Fondo de rescate comunitario. Vota para otorgar préstamos de energía a nuevos nodos."
              : "Community bailout fund. Vote to grant energy loans to new nodes."}
          </p>
          <button
            onClick={() => setIsRescateOpen(true)} // ⚡ CABLE CONECTADO
            className="w-full py-4 bg-purple-600 text-white rounded-2xl font-[1000] text-[10px] uppercase tracking-[0.3em] hover:bg-white hover:text-purple-600 transition-all shadow-[0_0_30px_rgba(168,85,247,0.3)]"
          >
            {lang === "es" ? "PROPONER_RESCATE" : "PROPOSE_BAILOUT"}
          </button>
        </div>

        {/* 📜 MÓDULO: PROTOCOLOS DE GASTO */}
        <div className="bg-[#050505] border border-white/5 p-10 rounded-[50px] relative">
          <h4 className="text-xl font-black italic text-white uppercase mb-4 tracking-tighter">
            Network Directives
          </h4>
          <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-8 leading-relaxed">
            {lang === "es"
              ? "Votación del destino del Tributo de Red (5%)."
              : "Network Tribute destination vote (5%)."}
          </p>
          <button className="w-full py-4 bg-white/5 border border-white/10 text-gray-600 rounded-2xl font-[1000] text-[10px] uppercase tracking-[0.3em] cursor-not-allowed">
            {lang === "es" ? "PRÓXIMAMENTE" : "COMING_SOON"}
          </button>
        </div>
      </div>
    </section>
  );
}
