"use client";

// FUERZA EL RENDERIZADO DINÁMICO PARA EVITAR EL 404 EN VERCEL
export const dynamic = "force-dynamic";

import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import CommunityTabs from "../components/CommunityTabs";

export default function CommunityPage() {
  const params = useParams();
  // FIX: Aseguramos que slug sea siempre un string para evitar errores de Supabase
  const slug =
    (Array.isArray(params?.slug) ? params.slug[0] : params?.slug) || "";

  const { user, isAdmin } = useAuth();
  const { t } = useLang();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<any[]>([]);
  const [hasAccess, setHasAccess] = useState(false);

  // --- CARGAR LIKES ---
  const loadLikes = async (postsData: any[]) => {
    const ids = postsData.map((p) => p.id);
    if (ids.length === 0) return;
    const { data } = await supabase
      .from("post_likes")
      .select("post_id")
      .in("post_id", ids);
    const count: Record<string, number> = {};
    data?.forEach((l) => {
      count[l.post_id] = (count[l.post_id] || 0) + 1;
    });
    setLikes(count);
  };

  // --- CARGAR POSTS (Memorizado para evitar bucles) ---
  const loadPosts = useCallback(async () => {
    if (!slug) return;
    setLoadingPosts(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setPosts(data);
      loadLikes(data);
    }
    setLoadingPosts(false);
  }, [slug]);

  // --- CARGAR COMUNIDAD ---
  useEffect(() => {
    async function loadCommunity() {
      if (!slug) return;
      const { data, error } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .single();

      if (!error && data) setCommunity(data);
    }
    loadCommunity();
  }, [slug]);

  // --- CARGAR ACCESO Y PRODUCTOS ---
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

    async function loadProducts() {
      const { data } = await supabase
        .from("community_products")
        .select("*")
        .eq("community_id", community.id);
      setProducts(data || []);
    }

    checkAccess();
    loadProducts();
    loadPosts();
  }, [community, isAdmin, user, loadPosts]);

  // --- ACCIONES ---
  async function handleCreatePost() {
    if (!newPost.trim() || !user) return;
    setPosting(true);
    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";

    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      title: "Publicación",
      content: newPost,
      author: authorName,
    });

    if (!error) {
      setNewPost("");
      loadPosts();
    }
    setPosting(false);
  }

  async function handleLike(postId: string) {
    if (!user) return alert("Inicia sesión");
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId });
    if (!error) loadPosts();
  }

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  if (!community)
    return (
      <div className="flex h-screen items-center justify-center bg-[#050505] text-white font-black tracking-widest animate-pulse">
        CARGANDO UMBRAL...
      </div>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white pb-20">
      {/* HERO SECTION */}
      <section className="relative border-b border-white/10 bg-gradient-to-b from-blue-600/10 to-transparent pt-32 pb-16 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-center md:text-left">
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter italic uppercase mb-4 leading-none">
              {community.title}
            </h1>
            <p className="text-gray-400 text-lg md:text-xl max-w-2xl italic font-medium">
              {community.description}
            </p>
            {community.is_premium && (
              <span className="inline-block mt-4 bg-blue-600 text-white text-[10px] font-black uppercase px-3 py-1 rounded-full tracking-widest">
                PREMIUM
              </span>
            )}
          </div>

          {(isAdmin || user?.id === community.owner_id) && (
            <div className="flex gap-4">
              <Link
                href="/creator/products"
                className="bg-white text-black px-6 py-3 rounded-2xl font-black uppercase text-xs hover:bg-gray-200 transition-all"
              >
                💰 Gestionar Precio
              </Link>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 mt-12">
        {locked ? (
          /* PAYWALL */
          <div className="max-w-2xl mx-auto text-center py-20 bg-white/[0.02] border border-white/10 rounded-[50px] backdrop-blur-3xl px-10">
            <div className="w-20 h-20 bg-blue-600 rounded-3xl mx-auto mb-8 flex items-center justify-center text-3xl shadow-2xl shadow-blue-600/40">
              💎
            </div>
            <h2 className="text-4xl font-black italic uppercase mb-4 tracking-tighter">
              Acceso Restringido
            </h2>
            <p className="text-gray-400 mb-10 text-lg italic">
              Este umbral requiere una membresía activa para visualizar el
              contenido exclusivo.
            </p>
            <div className="grid gap-4">
              {products.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {}}
                  className="w-full bg-white text-black py-4 rounded-2xl font-black uppercase text-sm tracking-widest hover:scale-[1.02] transition-all"
                >
                  Comprar {p.name} — ${p.price}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* CONTENT FEED */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <aside className="lg:col-span-3 hidden lg:block">
              <div className="sticky top-24 bg-white/5 border border-white/10 p-6 rounded-[32px]">
                <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-4">
                  Información
                </h4>
                <p className="text-gray-400 text-sm leading-relaxed italic">
                  {community.description}
                </p>
              </div>
            </aside>

            <div className="lg:col-span-9 space-y-10">
              <CommunityTabs>
                {(tab) => (
                  <div className="space-y-8">
                    {tab === "feed" && (
                      <>
                        {/* EDITOR */}
                        <div className="bg-[#0a0a0a] border border-white/10 p-6 rounded-[32px] focus-within:border-blue-500 transition-colors">
                          <textarea
                            className="w-full bg-transparent text-white outline-none resize-none text-lg italic placeholder:text-gray-600"
                            placeholder="¿Qué conocimiento compartirás hoy?"
                            rows={3}
                            value={newPost}
                            onChange={(e) => setNewPost(e.target.value)}
                          />
                          <div className="flex justify-end mt-4">
                            <button
                              onClick={handleCreatePost}
                              disabled={posting || !newPost.trim()}
                              className="bg-blue-600 text-white px-8 py-2 rounded-full font-black uppercase text-[11px] tracking-widest disabled:opacity-30 hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20"
                            >
                              {posting ? "PUBLICANDO..." : "PUBLICAR EN UMBRAL"}
                            </button>
                          </div>
                        </div>

                        {/* POSTS */}
                        {posts.map((post) => (
                          <article
                            key={post.id}
                            className="bg-[#0a0a0a] border border-white/5 p-8 rounded-[40px] hover:border-white/20 transition-all group"
                          >
                            <header className="flex justify-between items-center mb-6">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center font-black text-lg shadow-xl">
                                  {post.author?.[0]?.toUpperCase()}
                                </div>
                                <div>
                                  <h4 className="font-black text-white uppercase tracking-tight italic">
                                    {post.author}
                                  </h4>
                                  <span className="text-[10px] text-blue-400 font-bold tracking-widest uppercase">
                                    Miembro Verificado
                                  </span>
                                </div>
                              </div>
                              {isAdmin && (
                                <button
                                  onClick={() => handleDeletePost(post.id)}
                                  className="text-[10px] font-black text-gray-600 hover:text-red-500 uppercase tracking-widest transition-colors"
                                >
                                  Eliminar
                                </button>
                              )}
                            </header>
                            <div className="text-gray-300 text-xl leading-relaxed italic mb-8 px-2">
                              {post.content}
                            </div>

                            <div className="flex items-center gap-4 pt-6 border-t border-white/5">
                              <button
                                onClick={() => handleLike(post.id)}
                                className="flex items-center gap-2 bg-white/5 hover:bg-blue-600/20 px-5 py-2 rounded-full transition-all border border-white/5 group-hover:border-blue-500/50"
                              >
                                <span className="text-lg">⚡</span>
                                <span className="font-black text-sm">
                                  {likes[post.id] || 0}
                                </span>
                              </button>
                            </div>

                            <div className="mt-8 bg-white/[0.02] p-6 rounded-[32px] border border-white/5">
                              <Comments postId={post.id} isAdmin={isAdmin} />
                            </div>
                          </article>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </CommunityTabs>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

// --- SUBCOMPONENTE DE COMENTARIOS ---
function Comments({ postId, isAdmin }: { postId: string; isAdmin: boolean }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");

  const loadComments = useCallback(async () => {
    const { data } = await supabase
      .from("comments")
      .select("*")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    setComments(data || []);
  }, [postId]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  async function add() {
    if (!newComment.trim() || !user) return;
    const name =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";
    const { error } = await supabase
      .from("comments")
      .insert({ post_id: postId, content: newComment, author: name });
    if (!error) {
      setNewComment("");
      loadComments();
    }
  }

  return (
    <div className="space-y-4">
      {comments.map((c) => (
        <div key={c.id} className="flex justify-between items-start group">
          <p className="text-sm">
            <span className="font-black text-blue-400 uppercase tracking-tighter mr-2">
              {c.author}:
            </span>
            <span className="text-gray-400 italic">{c.content}</span>
          </p>
        </div>
      ))}
      <div className="flex gap-2 mt-6">
        <input
          className="flex-1 bg-black border border-white/10 p-3 rounded-2xl text-xs outline-none focus:border-blue-600 transition-all italic"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Añadir respuesta..."
        />
        <button
          onClick={add}
          className="bg-white text-black px-6 py-2 rounded-2xl text-[10px] font-black uppercase hover:bg-blue-600 hover:text-white transition-all"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
