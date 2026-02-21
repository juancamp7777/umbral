"use client";

export const dynamic = "force-dynamic";

import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import CommunityTabs from "../community/components/CommunityTabs";

export default function CommunityPage() {
  const params = useParams();
  const router = useRouter();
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

  // --- CARGAR POSTS (USANDO SLUG PARA COHERENCIA CON TU DB) ---
  const loadPosts = useCallback(async (communitySlug: string) => {
    setLoadingPosts(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", communitySlug) // VOLVEMOS A SLUG SEGÚN TU ERROR
      .order("created_at", { ascending: false });

    if (!error && data) {
      setPosts(data);
      loadLikes(data);
    }
    setLoadingPosts(false);
  }, []);

  // --- CARGAR COMUNIDAD Y RECURSOS ---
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
        loadPosts(slug);

        const { data: prods } = await supabase
          .from("community_products")
          .select("*")
          .eq("community_id", comm.id);
        setProducts(prods || []);

        if (isAdmin) {
          setHasAccess(true);
        } else if (user) {
          const { data: purchase } = await supabase
            .from("purchases")
            .select("*")
            .eq("community_id", comm.id)
            .eq("user_id", user.id)
            .eq("status", "active")
            .maybeSingle();
          setHasAccess(!!purchase);
        }
      }
    }
    loadData();
  }, [slug, user, isAdmin, loadPosts]);

  // --- ACCIONES DE POSTS ---
  async function handleCreatePost() {
    if (!newPost.trim() || !user || !community) return;
    setPosting(true);
    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";

    // FIX: Quitamos community_id que daba error y usamos solo community_slug
    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      content: newPost,
      author: authorName,
      title: "Publicación de Umbral",
    });

    if (error) {
      alert("Error al publicar: " + error.message);
    } else {
      setNewPost("");
      loadPosts(slug);
    }
    setPosting(false);
  }

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar este post definitivamente?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  async function handleLike(postId: string) {
    if (!user) return alert("Inicia sesión para enviar energía");
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId, user_id: user.id });
    if (!error) loadPosts(slug);
  }

  if (!community)
    return (
      <div className="flex h-screen items-center justify-center bg-black font-black uppercase tracking-[1em] animate-pulse text-white">
        INVOCANDO...
      </div>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white pb-32 pt-32">
      <div className="max-w-7xl mx-auto px-6">
        {/* HERO SECTION - DISEÑO AGRESIVO */}
        <section className="relative flex flex-col md:flex-row justify-between items-end gap-8 mb-24 border-b border-white/5 pb-20">
          <div className="flex-1">
            <h1 className="text-7xl md:text-[10rem] font-black italic uppercase tracking-tighter leading-[0.8] mb-8 drop-shadow-[0_10px_30px_rgba(0,0,0,1)]">
              {community.title}
            </h1>
            <p className="text-gray-500 text-2xl md:text-3xl italic font-medium max-w-3xl border-l-4 border-blue-600 pl-8 py-2">
              {community.description}
            </p>
          </div>

          {(isAdmin || user?.id === community.owner_id) && (
            <div className="flex gap-4 mb-4">
              <Link
                href="/creator/products"
                className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-5 rounded-[20px] font-black uppercase text-xs tracking-widest transition-all shadow-xl shadow-blue-600/20 active:scale-95"
              >
                💰 GESTIONAR PRECIO
              </Link>
              <button className="bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white border border-red-500/20 px-10 py-5 rounded-[20px] font-black uppercase text-xs tracking-widest transition-all active:scale-95">
                🗑️ ELIMINAR UMBRAL
              </button>
            </div>
          )}
        </section>

        {locked ? (
          <div className="max-w-3xl mx-auto text-center py-24 bg-white/[0.02] border border-white/10 rounded-[60px] backdrop-blur-3xl">
            <div className="text-6xl mb-8">💎</div>
            <h2 className="text-4xl font-black uppercase italic mb-6">
              Acceso Restringido
            </h2>
            <p className="text-gray-500 mb-12 text-lg italic">
              Este nivel de conocimiento requiere membresía activa.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
            {/* SIDEBAR */}
            <aside className="lg:col-span-3">
              <div className="sticky top-40 bg-white/[0.03] border border-white/10 p-10 rounded-[40px]">
                <h3 className="text-[11px] font-black uppercase tracking-[0.4em] text-blue-500 mb-6 italic">
                  MANIFIESTO
                </h3>
                <p className="text-gray-400 text-md leading-relaxed italic opacity-80">
                  {community.description}
                </p>
              </div>
            </aside>

            {/* FEED */}
            <div className="lg:col-span-9 space-y-16">
              <CommunityTabs>
                {(tab) => (
                  <div className="space-y-16 mt-4">
                    {tab === "feed" && (
                      <>
                        {/* EDITOR PREMIUM */}
                        <div className="bg-[#0a0a0a] border border-white/10 p-12 rounded-[50px] shadow-2xl focus-within:border-blue-500 transition-all duration-700">
                          <textarea
                            className="w-full bg-transparent text-white outline-none resize-none text-3xl italic placeholder:text-gray-800"
                            placeholder="¿Qué estás pensando?"
                            rows={3}
                            value={newPost}
                            onChange={(e) => setNewPost(e.target.value)}
                          />
                          <div className="flex justify-end mt-8">
                            <button
                              onClick={handleCreatePost}
                              disabled={posting || !newPost.trim()}
                              className="bg-blue-600 text-white px-14 py-5 rounded-full font-black uppercase text-xs tracking-[0.2em] disabled:opacity-10 hover:shadow-[0_0_40px_rgba(37,99,235,0.5)] transition-all"
                            >
                              {posting ? "TRANSMITIENDO..." : "PUBLICAR"}
                            </button>
                          </div>
                        </div>

                        {/* LISTA DE PUBLICACIONES */}
                        <div className="space-y-16">
                          {posts.map((post) => (
                            <article
                              key={post.id}
                              className="bg-[#0a0a0a] border border-white/5 p-14 rounded-[70px] hover:border-white/10 transition-all duration-700 group shadow-2xl"
                            >
                              <header className="flex justify-between items-center mb-12">
                                <div className="flex items-center gap-6">
                                  <div className="w-16 h-16 rounded-[22px] bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center font-black text-2xl text-white shadow-2xl shadow-blue-900/40">
                                    {post.author?.[0]?.toUpperCase()}
                                  </div>
                                  <div>
                                    <h4 className="font-black text-xl uppercase italic tracking-tight text-white">
                                      {post.author}
                                    </h4>
                                    <span className="text-[10px] text-blue-500 font-bold tracking-[0.3em] uppercase">
                                      MIEMBRO DEL UMBRAL
                                    </span>
                                  </div>
                                </div>
                                {isAdmin && (
                                  <button
                                    onClick={() => handleDeletePost(post.id)}
                                    className="text-[10px] font-black text-red-500/20 hover:text-red-500 uppercase tracking-widest transition-all p-3 bg-red-500/5 rounded-2xl border border-red-500/10"
                                  >
                                    ELIMINAR POST
                                  </button>
                                )}
                              </header>

                              <p className="text-gray-200 text-3xl italic leading-[1.5] mb-12 whitespace-pre-wrap px-4 font-medium">
                                {post.content}
                              </p>

                              {/* INTERACCIÓN RAYOS ⚡ */}
                              <div className="flex items-center gap-8 border-t border-white/5 pt-12">
                                <button
                                  onClick={() => handleLike(post.id)}
                                  className="flex items-center gap-4 group/bolt bg-white/[0.03] hover:bg-blue-600/10 px-8 py-4 rounded-3xl border border-white/5 hover:border-blue-500/50 transition-all shadow-lg"
                                >
                                  <span className="text-3xl group-hover/bolt:drop-shadow-[0_0_15px_rgba(59,130,246,1)] group-active/bolt:scale-[2] transition-all duration-300">
                                    ⚡
                                  </span>
                                  <span className="font-black text-xl text-gray-500 group-hover/bolt:text-blue-400">
                                    {likes[post.id] || 0}
                                  </span>
                                </button>
                              </div>

                              <div className="mt-12">
                                <Comments postId={post.id} isAdmin={isAdmin} />
                              </div>
                            </article>
                          ))}
                        </div>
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

  async function handleDeleteComment(commentId: string) {
    if (!confirm("¿Borrar respuesta?")) return;
    const { error } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId);
    if (!error) setComments((prev) => prev.filter((c) => c.id !== commentId));
  }

  return (
    <div className="bg-white/[0.01] p-10 rounded-[50px] border border-white/5 shadow-inner">
      <div className="space-y-8 mb-12">
        {comments.length > 0 ? (
          comments.map((c) => (
            <div
              key={c.id}
              className="flex justify-between items-start group/comment border-b border-white/[0.03] pb-6"
            >
              <p className="text-lg italic">
                <span className="font-black text-blue-500 uppercase mr-4 tracking-tighter">
                  {c.author}
                </span>
                <span className="text-gray-400">{c.content}</span>
              </p>
              {isAdmin && (
                <button
                  onClick={() => handleDeleteComment(c.id)}
                  className="opacity-0 group-hover/comment:opacity-100 text-[10px] font-black text-red-500 transition-all uppercase tracking-widest"
                >
                  BORRAR
                </button>
              )}
            </div>
          ))
        ) : (
          <p className="text-xs font-black text-gray-800 uppercase tracking-widest">
            Sinfonía de silencio...
          </p>
        )}
      </div>

      <div className="flex gap-4">
        <input
          className="flex-1 bg-black border border-white/10 p-5 rounded-3xl text-md outline-none focus:border-blue-600 transition-all italic text-white"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Responder..."
        />
        <button
          onClick={add}
          className="bg-white text-black px-10 py-2 rounded-2xl text-xs font-black uppercase tracking-widest hover:invert transition-all active:scale-95"
        >
          OK
        </button>
      </div>
    </div>
  );
}
