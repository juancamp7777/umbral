"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import CommunityTabs from "../components/CommunityTabs";

export default function CommunityPage() {
  const params = useParams();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { user, isAdmin } = useAuth();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!slug) return;
      const { data: comm } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .single();
      if (comm) {
        setCommunity(comm);
        const { data: pst } = await supabase
          .from("posts")
          .select("*")
          .eq("community_slug", slug)
          .order("created_at", { ascending: false });
        setPosts(pst || []);
      }
    }
    loadData();
  }, [slug]);

  const handleCreatePost = async () => {
    if (!newPost.trim() || !user) return;
    setPosting(true);
    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      content: newPost,
      author:
        user.user_metadata?.display_name ||
        user.email?.split("@")[0] ||
        "Founder",
    });
    if (!error) {
      setNewPost("");
      const { data } = await supabase
        .from("posts")
        .select("*")
        .eq("community_slug", slug)
        .order("created_at", { ascending: false });
      setPosts(data || []);
    }
    setPosting(false);
  };

  if (!community)
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );

  return (
    <main className="min-h-screen bg-[#050505] text-white font-sans antialiased">
      {/* NAVEGACIÓN PREMIUM */}
      <nav className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-12">
            <span className="text-2xl font-black tracking-tighter uppercase">
              Startup<span className="text-blue-500">.</span>
            </span>
          </div>
          <button className="bg-white text-black text-[10px] font-black px-6 py-2 rounded-full hover:bg-zinc-200 transition-all uppercase tracking-widest">
            Salir
          </button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-8 py-16 grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-24">
        <aside className="space-y-12">
          <section>
            <h2 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.4em] mb-6">
              Misión
            </h2>
            <p className="text-2xl font-light leading-snug text-zinc-200 italic">
              "{community.description || "Innovación sin límites."}"
            </p>
          </section>
        </aside>

        <section className="max-w-2xl">
          {/* USAMOS ANY EN EL ARGUMENTO PARA ROMPER EL CONFLICTO DE TIPOS EXTERNOS */}
          <CommunityTabs>
            {(tab: any) => (
              <div className="mt-8">
                {/* Ajustamos la lógica para que acepte tanto 'feed' como cualquier valor que tu componente use */}
                {(tab === "feed" || tab === "inicio") && (
                  <div className="space-y-16">
                    <div className="group border-b border-white/10 pb-12">
                      <textarea
                        className="w-full bg-transparent border-none text-2xl font-light placeholder:text-zinc-800 outline-none resize-none min-h-[120px]"
                        placeholder="¿Qué hito has alcanzado hoy?"
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                      />
                      <div className="flex justify-end mt-4">
                        <button
                          onClick={handleCreatePost}
                          disabled={posting}
                          className="bg-white text-black text-xs font-black px-10 py-3 rounded-full hover:scale-105 transition-all shadow-xl disabled:opacity-50"
                        >
                          {posting ? "..." : "PUBLICAR"}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-24">
                      {posts.map((post) => (
                        <article key={post.id} className="relative group">
                          <header className="flex items-center gap-5 mb-8">
                            <div className="w-12 h-12 bg-zinc-900 rounded-2xl flex items-center justify-center text-sm font-black border border-white/10">
                              {post.author?.[0]}
                            </div>
                            <div>
                              <h4 className="text-base font-bold text-white">
                                {post.author}
                              </h4>
                              <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
                                Global Member
                              </p>
                            </div>
                          </header>
                          <div className="text-xl font-light text-zinc-300 leading-relaxed mb-10">
                            {post.content}
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CommunityTabs>
        </section>
      </div>
    </main>
  );
}
