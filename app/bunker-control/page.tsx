"use client";
import React from "react";
import AuditModule from "@/components/AuditModule";

export default function BunkerControl() {
  return (
    <main className="min-h-screen bg-transparent p-10 font-mono">
      {/* Encabezado de Seguridad con escape de caracteres >>> */}
      <header className="max-w-7xl mx-auto mb-12">
        <h1 className="text-red-500 font-[1000] text-3xl italic uppercase tracking-tighter border-b border-red-500/20 pb-4">
          {">>>"} CENTRO DE MANDO: AUDITORÍA GLOBAL
        </h1>
        <p className="text-[10px] text-gray-600 uppercase tracking-[0.4em] mt-2">
          Sincronización inmutable con el núcleo de Supabase // Modo:
          Omnisciente
        </p>
      </header>

      <div className="max-w-7xl mx-auto">
        {/* communityId={null} activa el filtrado global en tu lógica de Supabase */}
        <AuditModule communityId={null} lang="es" />
      </div>

      <footer className="max-w-7xl mx-auto mt-12 opacity-20 hover:opacity-100 transition-opacity">
        <div className="h-[1px] bg-gradient-to-r from-transparent via-red-500/50 to-transparent mb-4" />
        <p className="text-[8px] text-center text-gray-500 uppercase tracking-[0.8em]">
          Protocolo Sentinel v4.0 // Acceso restringido al Arquitecto
        </p>
      </footer>
    </main>
  );
}
