"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import CommunityTabs from "../components/CommunityTabs";

export default function CommunityPage() {
  const params = useParams();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { user, isAdmin } = useAuth();
  const { t } = useLang();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [hasAccess, setHasAccess] = useState(false);

  // --- CARGA DE DATOS ---
  useEffect(() => {
    async function loadCommunity() {
      if (!slug) return;
      const { data } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .single();
      if (data) setCommunity(data);
    }
    loadCommunity();
  }, [slug]);

  useEffect(() => {
    if (!community) return;
    async function checkAccess() {
      if (isAdmin) {
        setHasAccess(true);
        return;
      }
      const { data } = await supabase
        .from("purchases")
        .select("*")
        .eq("community_id", community.id)
        .eq("user_id", user?.id)
        .eq("status", "active")
        .maybeSingle();
      setHasAccess(!!data);
    }
    checkAccess();
    loadPosts();
  }, [community, isAdmin, user]);

  async function loadPosts() {
    if (!slug) return;
    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });
    setPosts(data || []);
    if (data) loadLikes(data);
  }

  async function loadLikes(postsData: any[]) {
    const ids = postsData.map((p) => p.id);
    const { data } = await supabase
      .from("post_likes")
      .select("post_id")
      .in("post_id", ids);
    const count: Record<string, number> = {};
    data?.forEach((l) => {
      count[l.post_id] = (count[l.post_id] || 0) + 1;
    });
    setLikes(count);
  }

  async function handleCreatePost() {
    if (!newPost.trim() || !user) return;
    setPosting(true);
    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      title: "Publicación",
      content: newPost,
      author:
        user.user_metadata?.display_name ||
        user.email?.split("@")[0] ||
        "Member",
    });
    if (!error) {
      setNewPost("");
      loadPosts();
    }
    setPosting(false);
  }

  async function handleLike(postId: string) {
    if (!user) return;
    await supabase.from("post_likes").insert({ post_id: postId });
    loadPosts();
  }

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar publicación?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  if (!community)
    return (
      <div className="min-h-screen bg-[#020408] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#020408] text-[#f8fafc] selection:bg-blue-500/30 font-sans">
      {/* NAVEGACIÓN DE ALTO NIVEL */}
      <nav className="border-b border-white/5 bg-[#020408]/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-12">
            <Link
              href="/"
              className="font-black tracking-tighter text-2xl hover:opacity-80 transition-opacity"
            >
              STARTUP<span className="text-blue-500">.</span>
            </Link>
            <div className="hidden md:flex gap-8 text-[13px] font-bold uppercase tracking-widest text-gray-500">
              <Link
                href="/explore"
                className="hover:text-white transition-colors"
              >
                Explorar
              </Link>
              <Link href="/dashboard" className="text-white">
                Dashboard
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <button className="text-[11px] font-black bg-white/5 hover:bg-white/10 px-5 py-2.5 rounded-full border border-white/10 transition-all tracking-[0.1em]">
              SALIR
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-16 py-16">
        {/* COLUMNA IZQUIERDA: BRANDING & INFO */}
        <aside className="space-y-12">
          <div>
            <h2 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] mb-6">
              Sobre la Visión
            </h2>
            <p className="text-gray-400 text-lg leading-relaxed font-medium italic">
              "
              {community.description ||
                "Diseñar no para vender más, sino para impactar mejor."}
              "
            </p>
          </div>

          <div className="p-6 bg-blue-600/5 border border-blue-500/10 rounded-2xl">
            <h3 className="text-xs font-bold text-white mb-2">
              Estatus de Miembro
            </h3>
            <p className="text-gray-500 text-xs">
              Acceso verificado como{" "}
              {isAdmin ? "Administrador" : "Miembro Gold"}
            </p>
          </div>
        </aside>

        {/* COLUMNA DERECHA: EL CORE (FEED) */}
        <section className="space-y-12">
          <div className="border-b border-white/5 pb-4">
            <CommunityTabs>
              {(tab) => (
                <div className="mt-12 space-y-10">
                  {tab === "feed" && !locked && (
                    <>
                      {/* EDITOR PROFESIONAL */}
                      <div className="bg-[#0b0e14] border border-white/10 rounded-[2rem] p-8 shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-blue-600"></div>
                        <textarea
                          className="w-full bg-transparent text-white placeholder:text-gray-700 outline-none min-h-[120px] text-xl font-medium resize-none"
                          placeholder="¿Qué estás construyendo hoy?"
                          value={newPost}
                          onChange={(e) => setNewPost(e.target.value)}
                        />
                        <div className="flex justify-end mt-4 pt-4 border-t border-white/5">
                          <button
                            onClick={handleCreatePost}
                            disabled={posting}
                            className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-3 rounded-full font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-blue-600/20 active:scale-95 disabled:opacity-50"
                          >
                            {posting ? "PROCESANDO..." : "PUBLICAR"}
                          </button>
                        </div>
                      </div>

                      {/* LISTADO DE POSTS */}
                      <div className="space-y-8">
                        {posts.map((post) => (
                          <article
                            key={post.id}
                            className="bg-[#0b0e14] border border-white/5 rounded-[2rem] p-10 hover:border-blue-500/30 transition-all group shadow-sm"
                          >
                            <header className="flex justify-between items-center mb-8">
                              <div className="flex items-center gap-5">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gray-800 to-black flex items-center justify-center font-black text-xl border border-white/10 shadow-2xl">
                                  {post.author?.[0].toUpperCase()}
                                </div>
                                <div>
                                  <h4 className="font-bold text-lg text-white tracking-tight">
                                    {post.author}
                                  </h4>
                                  <p className="text-blue-500 text-[10px] font-black uppercase tracking-widest">
                                    Verified Builder
                                  </p>
                                </div>
                              </div>
                              {isAdmin && (
                                <button
                                  onClick={() => handleDeletePost(post.id)}
                                  className="opacity-0 group-hover:opacity-100 bg-red-500/10 text-red-500 text-[9px] font-black px-4 py-2 rounded-full border border-red-500/20 transition-all hover:bg-red-500 hover:text-white"
                                >
                                  ELIMINAR
                                </button>
                              )}
                            </header>

                            <div className="text-gray-200 text-xl leading-[1.7] font-normal mb-10">
                              {post.content}
                            </div>

                            <footer className="flex items-center gap-8 pt-8 border-t border-white/5">
                              <button
                                onClick={() => handleLike(post.id)}
                                className="flex items-center gap-3 group/btn"
                              >
                                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center group-hover/btn:bg-red-500/10 transition-colors">
                                  <span className="text-lg group-active/btn:scale-150 transition-transform">
                                    ❤️
                                  </span>
                                </div>
                                <span className="font-bold text-sm text-gray-500 group-hover/btn:text-white">
                                  {likes[post.id] || 0}
                                </span>
                              </button>
                            </footer>

                            <div className="mt-10">
                              <Comments postId={post.id} isAdmin={isAdmin} />
                            </div>
                          </article>
                        ))}
                      </div>
                    </>
                  )}
                  {locked && (
                    <div className="py-32 text-center bg-[#0b0e14] rounded-[3rem] border border-white/5 shadow-inner">
                      <span className="text-5xl mb-6 block">💎</span>
                      <h2 className="text-2xl font-black uppercase tracking-tighter">
                        Acceso Exclusivo
                      </h2>
                      <p className="text-gray-500 mt-2 max-w-xs mx-auto">
                        Esta sección del ecosistema es privada. Adquiere tu pase
                        para continuar.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </CommunityTabs>
          </div>
        </section>
      </div>
    </main>
  );
}

function Comments({ postId, isAdmin }: { postId: string; isAdmin: boolean }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at");
      setComments(data || []);
    }
    load();
  }, [postId]);

  async function add() {
    if (!newComment.trim() || !user) return;
    const { data, error } = await supabase
      .from("comments")
      .insert({
        post_id: postId,
        content: newComment,
        author:
          user.user_metadata?.display_name ||
          user.email?.split("@")[0] ||
          "Member",
      })
      .select()
      .single();
    if (!error && data) {
      setComments([...comments, data]);
      setNewComment("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {comments.map((c) => (
          <div
            key={c.id}
            className="flex justify-between items-start bg-white/[0.02] p-5 rounded-2xl border border-white/5"
          >
            <p className="text-[15px] leading-relaxed">
              <span className="text-blue-500 font-bold mr-3">{c.author}</span>
              <span className="text-gray-400 font-medium">{c.content}</span>
            </p>
            {isAdmin && (
              <button className="text-[9px] font-black text-red-500/30 hover:text-red-500 transition-colors">
                BORRAR
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-4 mt-8 bg-[#020408] p-2 rounded-[1.5rem] border border-white/5">
        <input
          className="flex-1 bg-transparent px-6 py-3 text-[15px] outline-none placeholder:text-gray-700"
          placeholder="Añadir una respuesta estratégica..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          onClick={add}
          className="bg-white text-black px-8 py-3 rounded-2xl text-[11px] font-black uppercase hover:bg-blue-500 hover:text-white transition-all"
        >
          ENVIAR
        </button>
      </div>
    </div>
  );
}
