"use client";
import { useEffect } from "react";

export default function ForbiddenTrap() {
 useEffect(() => {
    // 🚨 PROTOCOLO DE DEFENSA ACTIVA: Reporte de intrusión
    fetch("/api/v1/security/report-intruder", {
      method: "POST",
      headers: {
        "Content-Type": "application/json", // El "pasaporte" que garantiza la lectura
      },
      body: JSON.stringify({
        path: window.location.pathname,
        metadata: { type: "ROBOTS_TXT_VIOLATION" },
      }),
    });
  }, []);

  return (
    <main className="min-h-screen bg-transparent flex flex-col items-center justify-center p-6 text-center">
      <div className="w-16 h-16 border-2 border-red-600 rounded-full flex items-center justify-center animate-pulse mb-6">
        <span className="text-red-600 font-black">!</span>
      </div>
      <h1 className="text-white font-black text-2xl uppercase italic tracking-tighter">
        403 // ACCESS_DENIED
      </h1>
      <p className="text-gray-700 text-[10px] uppercase tracking-[0.4em] mt-4">
        Protocol violation detected. IP has been logged.
      </p>
    </main>
  );
}
