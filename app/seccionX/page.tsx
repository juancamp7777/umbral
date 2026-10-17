"use client";
import { useState } from "react";
import { useLang } from "../context/LanguageContext";

export default function SeccionX() {
  const [isOpen, setIsOpen] = useState(false);
  const { lang } = useLang();

  const analysisData = [
    {
      target: "Skool",
      status: lang === "es" ? "OBSOLETO" : "OBSOLETE",
      reason:
        lang === "es"
          ? "Arquitectura estática de 2010. Sin Arsenal ni IA predictiva."
          : "Static 2010 architecture. Lacks Arsenal and predictive AI.",
    },
    {
      target: "Discord",
      status: lang === "es" ? "CAÓTICO" : "CHAOTIC",
      reason:
        lang === "es"
          ? "Dispersión total en canales infinitos. Sin Bóveda estructurada."
          : "Total dispersion in infinite channels. No structured Vault.",
    },
    {
      target: "Circle",
      status: lang === "es" ? "LIMITADO" : "LIMITED",
      reason:
        lang === "es"
          ? "Estructura de foro pulida pero inerte. Sin alma de infraestructura."
          : "Polished but inert forum structure. No infrastructure soul.",
    },
    {
      target: "FB Groups",
      status: lang === "es" ? "CÁRCEL" : "PRISON",
      reason:
        lang === "es"
          ? "Propiedad ajena. El algoritmo decide quién ve tu autoridad."
          : "Third-party ownership. Algorithm decides who sees your authority.",
    },
    {
      target: "Teachable",
      status: lang === "es" ? "INERTES" : "INERT",
      reason:
        lang === "es"
          ? "Simples repositorios de video. Cero construcción de comunidad real."
          : "Simple video repositories. Zero real community building.",
    },
    {
      target: "Mighty Networks",
      status: lang === "es" ? "GENÉRICO" : "GENERIC",
      reason:
        lang === "es"
          ? "Red social blanca. Carece de Fricción Heroica y misticismo."
          : "White-label social network. Lacks Heroic Friction and mysticism.",
    },
    {
      target: "Slack",
      status: lang === "es" ? "CORPORATIVO" : "CORPORATE",
      reason:
        lang === "es"
          ? "Herramienta de empleo, no de soberanía. Los datos no son tuyos."
          : "Employment tool, not sovereignty. Data is not yours.",
    },
  ];

  return (
    <div className="mt-6 p-4 border-t border-white/5 text-center">
      <button
        onClick={() => setIsOpen(true)}
        className="group relative px-5 py-1.5 bg-red-950/10 border border-red-500/20 rounded-full overflow-hidden transition-all hover:border-red-500/50 shadow-[0_0_15px_rgba(220,38,38,0.1)]"
      >
        <div className="absolute inset-0 bg-red-600/5 opacity-0 group-hover:opacity-100 transition-opacity animate-pulse" />
        <span className="relative z-10 text-[8px] font-black text-red-500/70 tracking-[0.4em] uppercase group-hover:text-red-400">
          {lang === "es"
            ? "[ ACCEDER SECCIÓN X — PROTOCOLO ALPHA ]"
            : "[ ACCESS SECTION X — ALPHA PROTOCOL ]"}
        </span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[120] bg-black/95 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-500">
          <div className="relative max-w-lg w-full bg-[#050505] border border-red-500/30 rounded-[35px] p-8 md:p-10 overflow-hidden shadow-[0_0_100px_rgba(220,38,38,0.15)]">
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-6 right-6 text-gray-700 hover:text-red-500 font-black text-[9px] uppercase tracking-widest transition-colors"
            >
              [ {lang === "es" ? "CERRAR" : "CLOSE"} ]
            </button>

            <header className="mb-8 text-left">
              <h2 className="text-3xl font-[1000] uppercase italic tracking-tighter text-white mb-2 leading-none">
                {lang === "es" ? "SECCIÓN X" : "SECTION X"}
              </h2>
              <div className="flex items-center gap-3">
                <span className="px-2 py-0.5 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest rounded">
                  {lang === "es"
                    ? "ALTAMENTE CONFIDENCIAL"
                    : "HIGHLY CONFIDENTIAL"}
                </span>
              </div>
            </header>

            <div className="space-y-6 text-left overflow-y-auto max-h-[70vh] pr-2 custom-scrollbar">
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider leading-relaxed border-l border-red-500/20 pl-4 italic">
                {lang === "es"
                  ? '"Observamos cómo las estructuras antiguas colapsan bajo su propio peso."'
                  : '"We observe how ancient structures collapse under their own weight."'}
              </p>

              <div className="grid gap-3">
                {analysisData.map((item) => (
                  <div
                    key={item.target}
                    className="p-4 bg-white/[0.01] border border-white/5 rounded-2xl group hover:bg-red-950/10 hover:border-red-500/20 transition-all"
                  >
                    <div className="flex justify-between items-center mb-1">
                      <h4 className="text-[11px] font-[1000] text-white uppercase tracking-tighter">
                        {item.target}
                      </h4>
                      <span className="text-[7px] font-black text-red-600 uppercase tracking-widest animate-pulse">
                        {item.status}
                      </span>
                    </div>
                    <p className="text-[9px] text-gray-600 font-bold uppercase leading-tight tracking-tight group-hover:text-gray-300 transition-colors">
                      {item.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
