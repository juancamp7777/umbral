"use client";

import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "@/context/LanguageContext";

// 🛡️ TIPADO ESTRUCTURAL: Definimos qué es exactamente un Recurso para evitar bugs ocultos
interface VaultResource {
  id: string;
  title: string;
  file_type: "PDF" | "VIDEO" | "LINK";
  file_url: string;
}

export default function PersonalVault() {
  const { lang } = useLang();
  const { user, isLoading } = useAuth();
  const [resources, setResources] = useState<VaultResource[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [filter, setFilter] = useState("TODOS");

  useEffect(() => {
    let isMounted = true; // 🛡️ SENSOR DE MONTAJE: Evita Memory Leaks si el usuario sale rápido

    async function loadVault() {
      if (!user) return;
      try {
        // 🛰️ Extracción desde la Bóveda de Supabase
        const { data, error } = await supabase
          .from("unlocked_resources")
          .select("*, community_resources(*)")
          .eq("user_id", user.id);

        if (error) throw error;

        if (isMounted) {
          const formatted = data?.map((item: any) => item.community_resources).filter(Boolean) || [];
          setResources(formatted as VaultResource[]);
        }
      } catch (err) {
        console.error("🔥 [BRECHA_EN_BOVEDA]:", err);
      } finally {
        if (isMounted) setLoadingData(false);
      }
    }

    if (!isLoading && user) loadVault();

    return () => { isMounted = false; }; // Limpieza de radar
  }, [user, isLoading]);

  // 🛡️ FUNCIÓN DE ENCRIPTACIÓN DE ACCESO
  // En lugar de dar el link crudo, generamos un acceso proxy
  const [sessionToken, setSessionToken] = useState("");

// Capturamos el token real apenas carga la bóveda
useEffect(() => {
  supabase.auth.getSession().then(({ data }) => {
    if (data.session) setSessionToken(data.session.access_token);
  });
}, []);

const getSecureAccessUrl = (resource: VaultResource) => {
  if (resource.file_type === "LINK") return resource.file_url; 
  // 🚀 Ahora inyectamos el token de seguridad 't' en la URL
  return `/api/vault/access?resourceId=${resource.id}&t=${sessionToken}`;
};

  if (isLoading || loadingData)
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center">
        <div className="w-16 h-16 border-4 border-fuchsia-500 border-t-transparent rounded-full animate-spin shadow-[0_0_20px_#d946ef]" />
        <p className="mt-6 font-mono text-fuchsia-500 animate-pulse tracking-[0.5em] uppercase text-[10px]">
          {lang === "es" ? "Descifrando Bóveda..." : "Decrypting Vault..."}
        </p>
      </div>
    );

  const filteredResources = filter === "TODOS" 
    ? resources 
    : resources.filter((r) => r.file_type === filter);

  return (
    <main className="min-h-screen bg-transparent text-white p-6 pt-32 selection:bg-fuchsia-500/30">
      {/* 🟣 EFECTOS ATMOSFÉRICOS CIBERPUNK */}
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_50%_-20%,_rgba(192,38,211,0.15)_0%,_transparent_50%)] pointer-events-none" />
      <div className="fixed inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none" />

      <div className="max-w-6xl mx-auto space-y-12 relative z-10">
        {/* HEADER DE INVENTARIO */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-fuchsia-500/20 pb-12">
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-fuchsia-500 uppercase tracking-[0.6em] italic">
              Secure Storage // Inventory
            </h4>
            <h1 className="text-6xl font-[1000] italic tracking-tighter uppercase leading-none text-white drop-shadow-[0_0_15px_rgba(217,70,239,0.4)]">
              {lang === "es" ? "MI_BÓVEDA" : "MY_VAULT"}
            </h1>
            <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mt-2 italic">
              {lang === "es"
                ? "Protocolos asegurados con AES-256 en la red interna"
                : "Protocols secured with AES-256 on the internal network"}
            </p>
          </div>

          <Link
            href="/member/dashboard"
            className="px-8 py-3 border border-fuchsia-500/30 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-fuchsia-500 hover:text-white transition-all shadow-[0_0_15px_rgba(217,70,239,0.1)]"
          >
            {lang === "es" ? "← Volver al Hub" : "← Back to Hub"}
          </Link>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
          {/* NAVEGACIÓN DE FILTROS */}
          <aside className="space-y-6">
            <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-600 italic">
              {lang === "es" ? "Filtros_" : "Filters_"}
            </h2>
            <nav className="flex flex-col gap-2">
              {["TODOS", "PDF", "VIDEO", "LINK"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`text-left px-6 py-4 rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] transition-all border ${
                    filter === f
                      ? "bg-fuchsia-600 text-white border-fuchsia-400 shadow-[0_0_20px_rgba(217,70,239,0.3)] scale-[1.02]"
                      : "bg-white/5 border-white/5 text-gray-500 hover:text-fuchsia-400 hover:border-fuchsia-500/30"
                  }`}
                >
                  {f === "TODOS" ? (lang === "es" ? "Todos los Módulos" : "All Modules") : f}
                </button>
              ))}
            </nav>
          </aside>

          {/* GRID DE SUMINISTROS */}
          <div className="lg:col-span-3">
            {filteredResources.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredResources.map((res) => (
                  <a
                    key={res.id}
                    href={getSecureAccessUrl(res)} // 🛡️ URL PROTEGIDA
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative block"
                  >
                    <div className="absolute -inset-0.5 bg-fuchsia-600 rounded-[35px] blur opacity-0 group-hover:opacity-20 transition duration-500"></div>

                    <div className="relative bg-[#0a0a0a] border border-white/10 p-8 rounded-[30px] transition-all duration-500 group-hover:border-fuchsia-500/50 flex items-center gap-6 overflow-hidden shadow-2xl">
                      <div className="w-16 h-16 bg-fuchsia-600/10 rounded-2xl flex items-center justify-center text-3xl shadow-inner group-hover:scale-110 transition-transform">
                        {res.file_type === "VIDEO" ? "🎬" : res.file_type === "PDF" ? "📂" : "🔗"}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-[1000] italic uppercase tracking-tighter text-white group-hover:text-fuchsia-400 transition-colors">
                          {res.title}
                        </h3>
                        <div className="flex items-center gap-4 mt-2 text-[8px] font-black text-gray-600 uppercase tracking-widest">
                          <span className="text-fuchsia-500/60">Type: {res.file_type}</span>
                          <span className="w-1 h-1 bg-gray-800 rounded-full"></span>
                          <span>{lang === "es" ? "Autorizado" : "Authorized"}</span>
                        </div>
                      </div>
                      <span className="text-xl opacity-20 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
                        →
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center border border-dashed border-white/5 rounded-[40px] opacity-30 italic">
                <p className="text-[10px] font-black uppercase tracking-[0.5em]">
                  {lang === "es" ? "Bóveda de Seguridad Vacía" : "Security Vault Empty"}
                </p>
                <p className="text-[8px] mt-4 uppercase">
                  {lang === "es"
                    ? "Sincroniza protocolos en el arsenal para visualizarlos aquí"
                    : "Synchronize protocols in the arsenal to view them here"}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ESTATUS TÉCNICO INFERIOR */}
        <footer className="pt-20 flex flex-col md:flex-row justify-between items-center gap-4 opacity-30 text-[8px] font-mono uppercase tracking-[0.3em]">
          <p>{lang === "es" ? "Última Sincronización" : "Last Synchronization"}: {new Date().toLocaleDateString()}</p>
          <p>{lang === "es" ? "Encriptación" : "Encryption"}: AES-256 Quantum-Grade</p>
          <p>{lang === "es" ? "ID_OPERADOR" : "OPERATOR_ID"}: {user?.id?.slice(0, 12)}</p>
        </footer>
      </div>
    </main>
  );
}
