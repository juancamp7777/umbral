"use client";

// Fuerza a Next.js a no cachear de forma estática, evitando el 404 en Vercel
export const dynamic = "force-dynamic";

import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";

// IMPORT CORREGIDO: Subimos un nivel (..) para salir de [slug] y entramos a community
import CommunityTabs from "../community/components/CommunityTabs";

export default function CommunityPage() {
  const params = useParams();

  // Garantizamos que slug sea string.params.slug puede ser string o string[]
  const slug = Array.isArray(params?.slug)
    ? params.slug[0]
    : params?.slug || "";

  const { user, isAdmin } = useAuth();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  // --- CARGAR POSTS POR ID (Esto recupera el contenido antiguo) ---
  const loadPosts = useCallback(async (communityId: string) => {
    if (!communityId) return;
    setLoadingPosts(true);

    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_id", communityId) // Vinculación por ID real
      .order("created_at", { ascending: false });

    if (!error) {
      setPosts(data || []);
    } else {
      console.error("Error en Supabase posts:", error.message);
    }
    setLoadingPosts(false);
  }, []);

  // --- CARGAR DATOS DE LA COMUNIDAD ---
  useEffect(() => {
    async function loadCommunity() {
      if (!slug) return;

      const { data, error } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .single();

      if (!error && data) {
        setCommunity(data);
        // Cargamos los posts inmediatamente tenemos el ID
        loadPosts(data.id);
      } else {
        console.error("Error cargando comunidad:", error?.message);
      }
    }
    loadCommunity();
  }, [slug, loadPosts]);

  // --- COMPROBACIÓN DE ACCESO ---
  useEffect(() => {
    if (!community || !user) return;

    async function checkAccess() {
      if (isAdmin) {
        setHasAccess(true);
        return;
      }

      const { data } = await supabase
        .from("purchases")
        .select("*")
        .eq("community_id", community.id)
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();

      setHasAccess(!!data);
    }
    checkAccess();
  }, [community, user, isAdmin]);

  if (!community)
    return (
      <div className="h-screen bg-black text-white flex items-center justify-center font-black tracking-[0.4em] animate-pulse">
        ABRIENDO UMBRAL...
      </div>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white pt-24 pb-20 px-6">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12 border-b border-white/5 pb-10">
          <h1 className="text-5xl font-black italic uppercase tracking-tighter mb-4 text-white">
            {community.title}
          </h1>
          <p className="text-gray-400 text-lg italic">
            {community.description}
          </p>
        </header>

        {locked ? (
          <div className="bg-white/5 border border-white/10 p-12 rounded-[40px] text-center">
            <h2 className="text-2xl font-black uppercase italic mb-4">
              Contenido Reservado
            </h2>
            <p className="text-gray-400 mb-8">
              Únete a este umbral para acceder al conocimiento.
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Aquí pasamos la función que espera CommunityTabs */}
            <CommunityTabs>
              {(tab) => (
                <div className="mt-8">
                  {tab === "feed" && (
                    <div className="space-y-6">
                      {loadingPosts ? (
                        <p className="text-gray-600 animate-pulse uppercase text-xs font-black">
                          Sincronizando...
                        </p>
                      ) : posts.length === 0 ? (
                        <p className="text-gray-600 italic py-10">
                          El umbral está vacío por ahora.
                        </p>
                      ) : (
                        posts.map((post) => (
                          <article
                            key={post.id}
                            className="bg-[#0a0a0a] border border-white/5 p-8 rounded-[40px]"
                          >
                            <span className="text-blue-500 font-black text-xs uppercase tracking-widest block mb-4">
                              {post.author}
                            </span>
                            <p className="text-gray-300 text-lg leading-relaxed">
                              {post.content}
                            </p>
                          </article>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </CommunityTabs>
          </div>
        )}
      </div>
    </main>
  );
}
