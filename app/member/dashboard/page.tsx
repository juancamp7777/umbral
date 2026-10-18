"use client";

import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "@/context/LanguageContext";
export default function MemberDashboard() {
  const { user, isLoading } = useAuth();
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [myCommunities, setMyCommunities] = useState<any[]>([]);
  const { lang } = useLang(); // <--- AÑADIR ESTA LÍNEA
  const [stats, setStats] = useState<any>(null);
  useEffect(() => {
    async function loadMemberData() {
      if (!user) return;
      try {
        // 1. Traemos las suscripciones (Ya con la columna creada)
        const { data: subs, error: subsError } = await supabase
          .from("subscriptions")
          .select("community_id")
          .eq("user_id", user.id)
          .eq("status", "active");

        if (subsError) throw subsError;

        if (subs && subs.length > 0) {
          // Extraemos los IDs de forma limpia para evitar errores de tipo
          const communityIds = subs
            .map((s: any) => s.community_id)
            .filter(Boolean);

          if (communityIds.length > 0) {
            // 2. Buscamos las comunidades por ID de forma directa
            const { data: comms, error: commsError } = await supabase
              .from("communities")
              .select("id, name, title, slug")
              .in("id", communityIds);

            if (commsError) throw commsError;
            setMyCommunities(comms || []);
          }
        }
      } catch (err) {
        console.error("❌ FALLO_DE_PROTOCOLO:", err);
      }
    }
    if (!isLoading && user) loadMemberData();
  }, [user, isLoading]);
  if (isLoading)
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center">
        <div className="w-20 h-20 border-t-2 border-blue-500 rounded-full animate-spin mb-4 shadow-[0_0_20px_#9333ea]" />
        <p className="font-black text-blue-500 animate-pulse tracking-[0.8em] uppercase text-[10px]">
          {lang === "es"
            ? "Cargando Sistema Operativo..."
            : "Loading Operating System..."}
        </p>
      </div>
    );

  return (
    <main className="min-h-screen bg-transparent text-white p-6 pt-32 selection:bg-blue-600/30 overflow-x-hidden">
      {/* CAPA DE AMBIENTE GALÁCTICO */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_20%_30%,_rgba(147,51,234,0.05)_0%,_transparent_50%)] pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_80%_70%,_rgba(168,85,247,0.05)_0%,_transparent_50%)] pointer-events-none" />

      <div className="max-w-6xl mx-auto space-y-16 relative z-10">
        {/* HEADER DE ESTATUS ALPHA */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/5 pb-12 gap-8">
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.6em] italic animate-pulse">
              Identity Verified // Node Active
            </h4>
            <h1 className="text-6xl md:text-7xl font-[1000] italic tracking-tighter uppercase leading-none bg-gradient-to-r from-white via-white to-gray-600 bg-clip-text text-transparent">
              TACTICAL_HUB
            </h1>
          </div>
          <div className="flex gap-10">
            <div className="px-6 py-4 bg-blue-600/5 border border-blue-500/20 rounded-3xl backdrop-blur-xl shadow-[0_0_30px_rgba(147,51,234,0.05)]">
              <p className="text-[8px] font-black text-blue-400 uppercase tracking-widest mb-1">
                {lang === "es" ? "Frecuencia Total" : "Total Frequency"}
              </p>
              <p className="text-3xl font-[1000] italic text-white">
                {(stats?.total_likes || 0) * 10}
                <span className="text-blue-500 ml-1">⚡</span>
              </p>
            </div>
            <div className="px-6 py-4 bg-emerald-600/5 border border-emerald-500/20 rounded-3xl backdrop-blur-xl shadow-[0_0_30px_rgba(16,185,129,0.05)]">
              <p className="text-[8px] font-black text-emerald-400 uppercase tracking-widest mb-1">
                {lang === "es" ? "Protocolos Activos" : "Active Protocols"}
              </p>
              <p className="text-3xl font-[1000] italic text-white">
                {unlockedCount}
                <span className="text-emerald-500 ml-1">📦</span>
              </p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* COLUMNA IZQUIERDA: DESPLIEGUE DE FRENTES */}
          <div className="lg:col-span-2 space-y-10">
            <div className="flex items-center gap-6">
              <h2 className="text-[11px] font-black uppercase tracking-[0.5em] text-gray-500 italic whitespace-nowrap">
                {lang === "es" ? "Frentes Activos" : "Active Fronts"}
              </h2>
              <div className="h-[1px] w-full bg-gradient-to-r from-white/10 to-transparent"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {myCommunities.length > 0 ? (
                myCommunities.map((c) => (
                  <Link
                    key={c.id}
                    href={`/bunker/${c.slug}`}
                    className="group relative"
                  >
                    {/* EFECTO GLOW HOVER */}
                    <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-[45px] blur opacity-0 group-hover:opacity-20 transition duration-1000"></div>

                    <div className="relative bg-[#0a0a0a] border border-white/10 p-10 rounded-[40px] transition-all duration-500 group-hover:border-blue-500/50 group-hover:-translate-y-2 overflow-hidden shadow-2xl">
                      <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-10 transition-opacity">
                        <span className="text-7xl italic font-black">🛡️</span>
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-3xl font-[1000] italic tracking-tighter uppercase group-hover:text-blue-400 transition-colors leading-none">
                          {c.title || c.name}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_#10b981]"></span>
                          <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest italic">
                            {lang === "es"
                              ? `Conexión Segura // Nodo: ${c.slug}`
                              : `Secure Connection // Node: ${c.slug}`}
                          </p>
                        </div>
                      </div>
                      <div className="mt-12 flex items-center justify-between">
                        <span className="text-[10px] font-black text-blue-500 tracking-[0.3em] uppercase group-hover:translate-x-2 transition-transform duration-500">
                          {lang === "es"
                            ? "Sincronizar Búnker_"
                            : "Synchronize Bunker_"}
                        </span>
                        <span className="text-xl opacity-0 group-hover:opacity-100 group-hover:translate-x-0 -translate-x-4 transition-all duration-500">
                          →
                        </span>
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="col-span-2 p-20 bg-white/[0.01] border border-dashed border-white/5 rounded-[50px] text-center group cursor-pointer hover:bg-white/[0.02] transition-all">
                  <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-700 italic group-hover:text-blue-500 transition-colors">
                    {lang === "es"
                      ? "No se detectan conexiones activas"
                      : "No active connections detected"}
                  </p>
                  <Link
                    href="/explore"
                    className="text-blue-500 text-[10px] font-black uppercase mt-8 block hover:underline tracking-[0.4em] animate-bounce"
                  >
                    {lang === "es" ? "Expandir Red →" : "Expand Network →"}
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* COLUMNA DERECHA: ARSENAL PURO */}
          <div className="space-y-10">
            <div className="flex items-center gap-6">
              <h2 className="text-[11px] font-black uppercase tracking-[0.5em] text-gray-500 italic whitespace-nowrap">
                {lang === "es" ? "Arsenal de Poder" : "Power Arsenal"}
              </h2>
            </div>

            <div className="bg-[#0a0a0a] border border-white/5 rounded-[50px] p-10 space-y-8 relative overflow-hidden group shadow-2xl">
              {/* Resplandor de fondo interno */}
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-blue-600/10 blur-[80px] rounded-full group-hover:bg-blue-600/20 transition-all"></div>
              {/* 🧠 BOTÓN: RECALIBRACIÓN MENTAL (PÚRPURA CIBERPUNK) */}
              <Link
                href={
                  myCommunities.length > 0
                    ? `/${myCommunities[0].slug}?tab=arsenal&p=mindset`
                    : "/explore"
                }
                className="relative z-10 flex items-center justify-between p-6 bg-gradient-to-r from-purple-600/20 to-transparent border border-purple-500/40 rounded-3xl hover:border-purple-500 hover:scale-[1.05] transition-all group shadow-[0_0_30px_rgba(168,85,247,0.2)]"
              >
                <div className="flex flex-col text-left">
                  <span className="text-[11px] font-black uppercase tracking-widest text-white italic">
                    {lang === "es"
                      ? "Recalibración Mental"
                      : "Mental Recalibration"}
                  </span>
                  <span className="text-[7px] text-purple-400 font-black uppercase mt-1 tracking-widest italic">
                    {myCommunities.length > 0
                      ? `${lang === "es" ? "Nodo" : "Node"}: ${myCommunities[0].slug}`
                      : lang === "es"
                        ? "Conexión en curso_"
                        : "Connection in progress_"}
                  </span>
                </div>
                <div className="w-12 h-12 bg-purple-600/20 rounded-2xl flex items-center justify-center text-2xl group-hover:rotate-[360deg] transition-all duration-1000">
                  🧠
                </div>
              </Link>

              {/* 📦 MI BÓVEDA (INVENTARIO DE SUMINISTROS) */}
              <Link
                href="/boveda-personal"
                className="relative z-10 flex items-center justify-between p-6 bg-gradient-to-r from-emerald-600/10 to-transparent border border-emerald-500/20 rounded-3xl hover:border-emerald-500 hover:scale-[1.05] transition-all group/btn shadow-lg"
              >
                <div className="flex flex-col">
                  <span className="text-[11px] font-black uppercase tracking-widest text-white">
                    {lang === "es" ? "Mi Bóveda" : "My Vault"}
                  </span>
                  <span className="text-[7px] text-emerald-400 font-black uppercase mt-1 tracking-widest italic">
                    {lang === "es"
                      ? "Suministros Desbloqueados_"
                      : "Unlocked Supplies_"}
                  </span>
                </div>
                <div className="w-12 h-12 bg-emerald-600/20 rounded-2xl flex items-center justify-center text-2xl shadow-inner group-hover/btn:scale-110 transition-all">
                  📦
                </div>
              </Link>

              <div className="pt-10 border-t border-white/5 relative z-10">
                <div className="p-6 bg-black rounded-3xl border border-white/5 italic">
                  <p className="text-[9px] text-gray-500 font-black uppercase tracking-[0.2em] leading-relaxed">
                    {lang === "es"
                      ? "La IA no sustituye al operador; lo convierte en un arma de precisión."
                      : "AI does not replace the operator; it turns them into a precision weapon."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER TÉCNICO */}
        <footer className="pt-20 text-center opacity-20">
          <p className="text-[8px] font-mono text-gray-500 uppercase tracking-[1em]">
            Umbral OS // User Command Center // {new Date().getFullYear()}
          </p>
        </footer>
      </div>
    </main>
  );
}
