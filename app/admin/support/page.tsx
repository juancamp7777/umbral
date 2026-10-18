"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";

export default function AdminSupportPage() {
  const { isAdmin, isLoading } = useAuth(); // 🛡️ Sensor de carga inyectado
  const [tickets, setTickets] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (isAdmin && !isLoading) fetchTickets();
  }, [isAdmin, isLoading]);

  async function fetchTickets() {
    const { data, error } = await supabase
      .from("support_tickets")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error) setTickets(data || []);
    setFetching(false);
  }

  async function updateStatus(id: string, newStatus: string) {
    // ⚡ OPTIMISTIC UI: El ticket se resuelve instantáneamente en el radar
    setTickets(prev => 
      prev.map(t => t.id === id ? { ...t, status: newStatus } : t)
    );

    const { error } = await supabase
      .from("support_tickets")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      // Reversión de emergencia si falla la red
      console.error("Fallo de sincronía en soporte:", error.message);
      fetchTickets(); 
    }
  }

  // 🛰️ PROTOCOLO DE CARGA DE SEGURIDAD
  if (isLoading) return (
    <div className="h-screen bg-[#050505] flex flex-col items-center justify-center">
      <div className="w-12 h-12 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4" />
      <p className="text-[9px] font-black text-emerald-500 uppercase tracking-[1em] animate-pulse">
        Sincronizando Soporte...
      </p>
    </div>
  );

  if (!isAdmin) return (
    <div className="h-screen bg-[#050505] flex items-center justify-center p-20 text-center uppercase font-black text-red-600 tracking-widest border-2 border-red-900/20 m-10 rounded-[50px]">
      Acceso Denegado: Protocolo de Seguridad Activo
    </div>
  );

  return (
    <main className="min-h-screen bg-transparent text-white p-8 md:p-20 selection:bg-emerald-500/30">
      <header className="mb-12 border-l-4 border-emerald-500 pl-8 space-y-2">
        <h1 className="text-5xl md:text-7xl font-[1000] uppercase italic tracking-tighter leading-none">
          GESTIÓN_DE_INCIDENCIAS
        </h1>
        <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.5em] mt-2 opacity-60">
          Centro de Comando de Soporte // Umbral Intel
        </p>
      </header>

      <div className="space-y-6">
        {tickets.map((ticket) => (
          <div
            key={ticket.id}
            className={`p-10 rounded-[40px] border transition-all duration-700 ${
              ticket.status === "resolved" 
                ? "bg-white/[0.02] border-white/5 opacity-40 grayscale" 
                : "bg-[#0a0a0a] border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] hover:border-emerald-500/30"
            }`}
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                   <span className={`h-2 w-2 rounded-full ${ticket.status === 'open' ? 'bg-blue-500 animate-pulse' : 'bg-emerald-500'}`} />
                   <span className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-500">
                    ID: {ticket.id.slice(0, 8)}
                  </span>
                </div>
                <h3 className="text-2xl font-black uppercase italic tracking-tight text-white group-hover:text-emerald-500 transition-colors">
                  {ticket.subject}
                </h3>
              </div>
              <p className="text-[10px] text-gray-600 font-mono bg-black/50 px-4 py-2 rounded-full border border-white/5">
                {new Date(ticket.created_at).toLocaleString()}
              </p>
            </div>

            <p className="text-gray-400 text-base mb-8 font-medium leading-relaxed max-w-3xl">
              {ticket.message}
            </p>

            {ticket.status !== "resolved" && (
              <button
                onClick={() => updateStatus(ticket.id, "resolved")}
                className="group relative overflow-hidden text-[10px] font-black uppercase tracking-[0.2em] bg-white text-black px-8 py-4 rounded-2xl transition-all active:scale-95"
              >
                <span className="relative z-10">Marcar como Resuelto ✓</span>
                <div className="absolute inset-0 bg-emerald-500 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
              </button>
            )}
          </div>
        ))}

        {tickets.length === 0 && !fetching && (
          <div className="text-center py-32 border-2 border-dashed border-white/5 rounded-[50px]">
            <p className="text-gray-700 font-[1000] uppercase text-sm tracking-[1em] italic">
              Red Limpia // Sin Incidencias
            </p>
          </div>
        )}
      </div>
    </main>
  );
}