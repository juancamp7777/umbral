"use client";

import { usePathname } from "next/navigation";
import FilamentCore from "./FilamentCore";
import UmbralCodex from "./UmbralCodex";
import ExecutionPulse from "./ExecutionPulse";
import LockdownOverlay from "./LockdownOverlay";
import Header from "./Header";
import AscensionTicker from "./AscensionTicker";
import { useLang } from "../context/LanguageContext";

/**
 * Cromo global del sitio: cintilla, header fantasma, el Codex y overlays.
 * Se oculta en la portada "/" (que trae su propia navegación limpia).
 * En el resto de páginas funciona exactamente igual que antes.
 */
export default function SiteChrome() {
  const pathname = usePathname();
  const { lang } = useLang();
  if (pathname === "/") return null;

  return (
    <>
      {/* 🌌 NÚCLEO GLOBAL VIVO: fondo de filamentos en TODAS las páginas internas.
          Fijo, detrás de todo (-z-10), sin bloquear clics. Reacciona al mouse en
          cualquier página (listeners en window) y las ondas salen al hacer clic. */}
      <div aria-hidden className="fixed inset-0 -z-10 pointer-events-none" style={{ opacity: 0.4 }}>
        <FilamentCore coreGlow={0.2} />
      </div>

      {/* 🛰️ EL CODEX: abajo a la izquierda, dice qué hay en cada página y qué hace cada botón */}
      <UmbralCodex />
      <ExecutionPulse />
      <LockdownOverlay />

      {/* 🏛️ Barra superior: la cintilla siempre visible y, al llevar el mouse arriba, el menú */}
      <div className="fixed top-0 left-0 w-full z-[7000] group/global-header">
        {/* CAPA 1: LA CINTILLA (nodos conectados, nodos de caza y lo que pasa en la red, en vivo) */}
        <div className="relative z-[7001] bg-[#050505] border-b border-white/5 h-7">
          <AscensionTicker lang={lang} />
        </div>

        <div className="transition-all duration-300 ease-out transform -translate-y-full opacity-0 group-hover/global-header:translate-y-0 group-hover/global-header:opacity-100 bg-[#050505]/95 backdrop-blur-3xl shadow-[0_30px_80px_rgba(0,0,0,0.9)]">
          <Header />
        </div>

        {/* Sensor invisible para abrir el menú */}
        <div className="absolute top-0 left-0 w-full h-12 -z-10 bg-transparent" />
      </div>
    </>
  );
}
