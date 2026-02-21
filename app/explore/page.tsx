"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";

export default function ExplorePage() {
  const [communities, setCommunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadCommunities() {
      try {
        setLoading(true);
        // Traemos todo para descartar problemas de filtros
        const { data, error } = await supabase.from("communities").select("*");

        if (error) {
          setErrorMsg(error.message);
          console.error("Error de Supabase:", error);
        } else {
          setCommunities(data || []);
        }
      } catch (err: any) {
        setErrorMsg(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadCommunities();
  }, []);

  if (loading)
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center text-white font-black animate-pulse uppercase tracking-[0.5em]">
        Invocando Umbrales...
      </div>
    );

  return (
    <main className="min-h-screen bg-[#050505] text-white pt-32 px-6">
      <div className="max-w-7xl mx-auto space-y-16">
        {/* Cabecera */}
        <div className="space-y-4">
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter italic uppercase">
            Explorar Umbrales
          </h1>
          <p className="text-gray-400 text-xl max-w-2xl font-medium">
            Descubre comunidades exclusivas donde la profundidad es la norma.
          </p>
        </div>

        {/* Sección de Alerta si hay error (Debug) */}
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl text-red-400 text-sm font-mono">
            ⚠️ Error detectado: {errorMsg}
          </div>
        )}

        {/* Lista de Comunidades */}
        {communities.length === 0 ? (
          <div className="bg-white/5 border border-dashed border-white/10 rounded-[40px] p-20 text-center">
            <p className="text-gray-500 text-lg mb-6 uppercase tracking-widest font-bold">
              {errorMsg
                ? "Error de conexión con la base de datos"
                : "No se encontraron filas en la tabla 'communities'"}
            </p>
            <Link
              href="/register"
              className="bg-blue-600 text-white px-8 py-3 rounded-full font-black uppercase text-xs tracking-widest hover:bg-blue-500 transition-all"
            >
              Crear la primera comunidad
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {communities.map((c) => (
              <Link
                href={`/${c.slug}`}
                key={c.id}
                className="group relative bg-white/[0.02] border border-white/5 p-8 rounded-[40px] hover:border-blue-500/50 transition-all duration-500 shadow-2xl block"
              >
                <div className="absolute -inset-px bg-gradient-to-br from-blue-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-[40px]" />
                <div className="relative z-10 space-y-6">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-2xl shadow-xl shadow-blue-600/30 font-black">
                    {c.title ? c.title[0] : "?"}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black group-hover:text-blue-400 transition-colors uppercase italic tracking-tighter">
                      {c.title || "Sin título"}
                    </h3>
                    <p className="text-gray-500 line-clamp-2 mt-2 font-medium">
                      {c.description || "Sin descripción disponible."}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
