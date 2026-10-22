"use client";
import { tL } from "@/lib/languages";

import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext"; // 🚀 Importación vital
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";

export default function MyProjectsPage() {
  const { user, isLoading } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);
  const { lang } = useLang(); // 🔗 Consumiendo la frecuencia global de Umbral

  useEffect(() => {
    async function getMyCommunities() {
      if (!user) return;

      try {
        // Buscamos comunidades donde el ID del usuario coincida con el dueño
        const { data, error } = await supabase
          .from("communities")
          .select("id, title, description, category, is_premium, created_at, slug, owner_id, price, status, paypal_plan_id, helio_link, tenant_id")
          .eq("owner_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        setProjects(data || []);
      } catch (err) {
        console.error("Error al sincronizar proyectos:", err);
      } finally {
        setFetching(false);
      }
    }

    if (!isLoading && user) {
      getMyCommunities();
    } else if (!isLoading && !user) {
      setFetching(false);
    }
  }, [user, isLoading]);

  if (isLoading || fetching) {
    return (
      <div className="h-screen bg-[#050505] flex items-center justify-center">
        <span className="text-[10px] font-black tracking-[1em] uppercase animate-pulse text-blue-500">
          Sincronizando Archivos...
        </span>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-transparent text-white pt-32 pb-20 px-6 font-sans">
      <div className="max-w-6xl mx-auto">
        <header className="mb-16">
          <h2 className="text-6xl md:text-8xl font-black uppercase italic tracking-tighter leading-none mb-4">
            {tL(lang, "Mis Proyectos", "My Projects")}
          </h2>
          <p className="text-gray-500 text-sm uppercase tracking-[0.4em] font-bold border-l-2 border-blue-600 pl-6">
            {tL(lang, "Gestión de tus umbrales activos y dominios", "Management of your active thresholds and domains")}
          </p>
        </header>

        {projects.length === 0 ? (
          <div className="border-2 border-dashed border-white/5 rounded-[40px] p-20 flex flex-col items-center justify-center text-center group hover:border-blue-500/30 transition-all duration-500">
            <span className="text-4xl mb-6 opacity-20 group-hover:scale-110 transition-transform">
              📂
            </span>
            <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.3em] mb-8">
              {tL(lang, "No se han detectado umbrales bajo tu mando", "No thresholds detected under your command")}
            </p>
            <Link
              href="/creator/new-community"
              className="bg-white text-black px-10 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-blue-600 hover:text-white transition-all"
            >
              {tL(lang, "+ Fundar primer proyecto", "+ Initialize first project")}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {projects.map((p) => (
              <div key={p.id} className="group relative">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-emerald-600 rounded-[32px] opacity-0 group-hover:opacity-20 transition duration-500 blur"></div>
                <div className="relative bg-[#0a0a0a] border border-white/10 p-10 rounded-[30px] h-full flex flex-col justify-between hover:border-white/20 transition-all">
                  <div>
                    <div className="flex justify-between items-start mb-6">
                      <span className="text-2xl">🏛️</span>
                      {p.is_premium && (
                        <span className="text-[8px] font-black bg-blue-600 px-2 py-1 rounded text-white uppercase tracking-tighter">
                          Premium
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl font-black uppercase italic tracking-tighter mb-4 group-hover:text-blue-500 transition-colors">
                      {p.name || p.title}
                    </h3>
                    <p className="text-gray-500 text-[10px] leading-relaxed uppercase tracking-widest font-bold opacity-70">
                      /{p.slug}
                    </p>
                  </div>
                  <Link
                    href={`/${p.slug}`}
                    className="mt-10 flex items-center gap-2 text-[10px] font-black tracking-[0.3em] text-white/40 uppercase group-hover:text-blue-500 transition-all"
                  >
                    {tL(lang, "Gestionar", "Manage")} <span>→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
