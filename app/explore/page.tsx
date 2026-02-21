"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function ExplorePage() {
  const [communities, setCommunities] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("communities")
        .select("*")
        .eq("is_public", true);
      setCommunities(data || []);
    }
    load();
  }, []);

  return (
    <main className="min-h-screen bg-[#050505] pt-20 pb-20 px-6">
      <div className="max-w-7xl mx-auto">
        <header className="mb-16">
          <h1 className="text-5xl font-black tracking-tighter mb-4">
            Explorar Umbrales
          </h1>
          <p className="text-gray-400 text-xl max-w-2xl">
            Descubre comunidades exclusivas donde la profundidad es la norma, no
            la excepción.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {communities.map((c) => (
            <Link key={c.id} href={`/${c.slug}`} className="group relative">
              <div className="absolute inset-0 bg-blue-600/5 rounded-[40px] blur-xl opacity-0 group-hover:opacity-100 transition-all" />
              <div className="relative bg-[#0a0a0a] border border-white/5 p-8 rounded-[40px] h-full flex flex-col justify-between hover:border-white/20 transition-all shadow-2xl">
                <div>
                  <div className="flex justify-between items-start mb-6">
                    <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center text-2xl shadow-inner">
                      {c.is_premium ? "💎" : "🌐"}
                    </div>
                    {c.is_premium && (
                      <span className="text-[10px] font-black uppercase tracking-widest bg-blue-600/10 text-blue-400 px-3 py-1 rounded-full border border-blue-600/20">
                        Premium
                      </span>
                    )}
                  </div>
                  <h3 className="text-2xl font-black mb-3 group-hover:text-blue-400 transition-colors">
                    {c.title}
                  </h3>
                  <p className="text-gray-400 text-sm leading-relaxed line-clamp-3">
                    {c.description}
                  </p>
                </div>

                <div className="mt-8 flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500">
                    Click para entrar →
                  </span>
                  <div className="flex -space-x-2">
                    {/* Simulación de avatares de miembros */}
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-6 w-6 rounded-full border-2 border-black bg-gray-800"
                      />
                    ))}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
