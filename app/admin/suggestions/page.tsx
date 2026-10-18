"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";

export default function AdminSuggestionsPage() {
  const { isAdmin, isLoading } = useAuth(); // 🛡️ Inyectamos isLoading para el sensor de carga
  const [suggestions, setSuggestions] = useState<any[]>([]);

  useEffect(() => {
    if (isAdmin && !isLoading) fetchSuggestions();
  }, [isAdmin, isLoading]);

  async function fetchSuggestions() {
    const { data } = await supabase
      .from("dev_suggestions")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setSuggestions(data);
  }

  async function updateStatus(id: string, newStatus: string) {
    // ⚡ RESPUESTA INSTANTÁNEA: Actualizamos en la UI antes de la confirmación del servidor
    setSuggestions(prev => 
      prev.map(s => s.id === id ? { ...s, status: newStatus } : s)
    );

    const { error } = await supabase
      .from("dev_suggestions")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      // Si falla, revertimos y avisamos al búnker
      fetchSuggestions();
      console.error("Fallo de sincronía en protocolo:", error);
    }
  }

  // 🛰️ SENSOR DE AUTORIDAD EN CARGA
  if (isLoading) return (
    <div className="h-screen bg-[#050505] flex items-center justify-center text-[10px] font-black tracking-[1em] text-blue-500 animate-pulse uppercase">
      Escaneando Credenciales...
    </div>
  );

  if (!isAdmin) return (
    <div className="p-20 text-center uppercase font-black text-red-500 bg-[#050505] h-screen">
      Acceso Denegado: Protocolo de Seguridad Activo
    </div>
  );

  return (
    <main className="min-h-screen bg-transparent text-white p-8 md:p-20 selection:bg-emerald-500/30">
      <header className="mb-12 border-l-4 border-emerald-500 pl-6">
        <h1 className="text-4xl md:text-6xl font-[1000] uppercase italic tracking-tighter leading-none">
          GESTIÓN_DE_PROTOCOLOS
        </h1>
        <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.5em] mt-2 opacity-60">
          Revisión de Integraciones y Feedback de Arquitectos
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8">
        {suggestions.map((s) => (
          <div
            key={s.id}
            className="group bg-[#0a0a0a] border border-white/5 p-8 md:p-12 rounded-[50px] shadow-2xl flex flex-col md:flex-row justify-between gap-10 hover:border-emerald-500/20 transition-all duration-500"
          >
            <div className="flex-1">
              {/* INDICADOR DE ESTADO ACTUAL */}
              <div className="flex items-center gap-3 mb-4">
                <span className={`h-2 w-2 rounded-full animate-pulse ${
                  s.status === 'integrated' ? 'bg-emerald-500' : 
                  s.status === 'declined' ? 'bg-red-500' : 'bg-yellow-500'
                }`} />
                <span className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-600">
                  Estado Actual: {s.status.replace("_", " ")}
                </span>
              </div>

              <h3 className="text-2xl font-black uppercase italic text-white mb-3 group-hover:text-emerald-500 transition-colors">
                {s.title}
              </h3>
              <p className="text-gray-400 text-sm mb-6 leading-relaxed font-medium">
                {s.description}
              </p>
              
              {s.code_snippet && (
                <div className="relative group/code">
                  <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-blue-500/20 rounded-2xl blur opacity-0 group-hover/code:opacity-100 transition duration-1000"></div>
                  <pre className="relative bg-black p-6 rounded-2xl text-[10px] font-mono text-emerald-400/80 overflow-x-auto border border-white/5">
                    {s.code_snippet}
                  </pre>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 min-w-[220px] bg-white/[0.02] p-6 rounded-[35px] border border-white/5">
              <p className="text-[8px] font-black text-gray-700 uppercase mb-4 tracking-[0.3em] text-center">
                Módulos de Decisión
              </p>
              {["under_review", "planned", "integrated", "declined"].map((status) => (
                <button
                  key={status}
                  onClick={() => updateStatus(s.id, status)}
                  className={`text-[9px] font-black uppercase py-4 rounded-2xl transition-all border ${
                    s.status === status 
                      ? "bg-emerald-600 border-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)]" 
                      : "bg-black border-white/5 text-gray-600 hover:border-emerald-500/40 hover:text-gray-300"
                  }`}
                >
                  {status.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
