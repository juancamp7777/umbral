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
 * Cromo global del sitio: ticker, header fantasma y overlays.
 * Se oculta en la portada "/" (que trae su propia navegación limpia).
 * En el resto de páginas funciona exactamente igual que antes.
 */
export default function SiteChrome() {
  const pathname = usePathname();
  const { lang } = useLang(); // idioma global (antes el ticker estaba quemado en "es")
  if (pathname === "/") return null;

  return (
    <>
      {/* 🌌 NÚCLEO GLOBAL VIVO: fondo de filamentos en TODAS las páginas internas.
          Fijo, detrás de todo (-z-10), sin bloquear clics. Reacciona al mouse en
          cualquier página (listeners en window) y las ondas salen al hacer clic. */}
      <div aria-hidden className="fixed inset-0 -z-10 pointer-events-none" style={{ opacity: 0.4 }}>
        <FilamentCore coreGlow={0.2} />
      </div>

      {/* 🛰️ EL CODEX */}
      <UmbralCodex />
      <ExecutionPulse />
      <LockdownOverlay />

      {/* 🏛️ ESTRUCTURA DE AUTORIDAD UNIFICADA */}
      <div className="fixed top-0 left-0 w-full z-[7000] group/global-header">
        {/* CAPA 1: EL ALGORITMO */}
        <div className="relative z-[7001] bg-[#050505] border-b border-white/5 h-7">
          <AscensionTicker lang={lang} />
        </div>

        {/* CAPA 2: EL HEADER FANTASMA */}
        <div className="transition-all duration-500 ease-out transform -translate-y-full opacity-0 group-hover/global-header:translate-y-0 group-hover/global-header:opacity-100 group-hover/global-header:scale-100 bg-transparent group-hover/global-header:bg-[#050505]/95 group-hover/global-header:backdrop-blur-3xl group-hover/global-header:shadow-[0_40px_100px_rgba(0,0,0,1)]">
          <Header />
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-32 h-[1px] bg-blue-500/20 opacity-0 group-hover/global-header:opacity-100 transition-opacity" />
        </div>

        {/* 🛰️ SENSOR DE ACTIVACIÓN INVISIBLE */}
        <div className="absolute top-0 left-0 w-full h-14 -z-10 bg-transparent" />
      </div>
    </>
  );
}
