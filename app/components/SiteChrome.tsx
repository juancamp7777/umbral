"use client";

import { usePathname } from "next/navigation";
import FilamentCore from "./FilamentCore";
import ExecutionPulse from "./ExecutionPulse";
import LockdownOverlay from "./LockdownOverlay";
import Header from "./Header";

/**
 * Cromo global del sitio: ticker, header fantasma y overlays.
 * Se oculta en la portada "/" (que trae su propia navegación limpia).
 * En el resto de páginas funciona exactamente igual que antes.
 */
export default function SiteChrome() {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <>
      {/* 🌌 NÚCLEO GLOBAL VIVO: fondo de filamentos en TODAS las páginas internas.
          Fijo, detrás de todo (-z-10), sin bloquear clics. Reacciona al mouse en
          cualquier página (listeners en window) y las ondas salen al hacer clic. */}
      <div aria-hidden className="fixed inset-0 -z-10 pointer-events-none" style={{ opacity: 0.4 }}>
        <FilamentCore coreGlow={0.2} />
      </div>

      <ExecutionPulse />
      <LockdownOverlay />

      {/* 🏛️ Barra superior: el menú aparece al llevar el mouse arriba (sin ticker de relleno) */}
      <div className="fixed top-0 left-0 w-full z-[7000] group/global-header">
        {/* Franja fina siempre visible que invita a abrir el menú */}
        <div className="h-1.5 bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />

        <div className="transition-all duration-300 ease-out transform -translate-y-full opacity-0 group-hover/global-header:translate-y-0 group-hover/global-header:opacity-100 bg-[#050505]/95 backdrop-blur-3xl shadow-[0_30px_80px_rgba(0,0,0,0.9)]">
          <Header />
        </div>

        {/* Sensor invisible para abrir el menú */}
        <div className="absolute top-0 left-0 w-full h-12 -z-10 bg-transparent" />
      </div>
    </>
  );
}
