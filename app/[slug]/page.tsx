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

  const loadPosts = useCallback(async (communityId: string) => {
    setLoadingPosts(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_id", communityId)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setPosts(data);
      loadLikes(data);
    }
    setLoadingPosts(false);
  }, []);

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
        loadPosts(comm.id);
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

  async function handleCreatePost() {
    if (!newPost.trim() || !user || !community) return;
    setPosting(true);

    // IMPORTANTE: Aseguramos que el post se vincule al ID de la comunidad actual
    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";
    const { error } = await supabase.from("posts").insert({
      community_id: community.id, // Vínculo relacional
      community_slug: slug, // Vínculo por URL
      content: newPost,
      author: authorName,
    });

    if (error) {
      alert("Error al publicar: " + error.message);
    } else {
      setNewPost("");
      loadPosts(community.id);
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
    if (!error) loadPosts(community.id);
  }

  if (!community)
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <div className="text-white font-black uppercase tracking-[0.8em] animate-pulse">
          INVOCANDO...
        </div>
      </div>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white pb-32 pt-32 selection:bg-blue-500/30">
      <div className="max-w-7xl mx-auto px-6">
        {/* HERO SECTION - IMPACTO TOTAL */}
        <section className="relative flex flex-col md:flex-row justify-between items-end gap-8 mb-24 border-b border-white/5 pb-16">
          <div className="flex-1">
            <h1 className="text-6xl md:text-9xl font-black italic uppercase tracking-tighter leading-[0.85] mb-6 drop-shadow-2xl">
              {community.title}
            </h1>
            <p className="text-gray-500 text-xl md:text-2xl italic font-medium max-w-2xl border-l-2 border-blue-600 pl-6">
              {community.description}
            </p>
          </div>

          {(isAdmin || user?.id === community.owner_id) && (
            <div className="flex gap-4 mb-2">
              <Link
                href="/creator/products"
                className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest transition-all shadow-xl shadow-blue-600/20 active:scale-95"
              >
                💰 GESTIONAR PRECIO
              </Link>
              <button className="bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white border border-red-500/20 px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest transition-all active:scale-95">
                🗑️ ELIMINAR UMBRAL
              </button>
            </div>
          )}
        </section>

        {locked ? (
          <div className="max-w-3xl mx-auto text-center py-24 bg-white/[0.02] border border-white/10 rounded-[60px] backdrop-blur-3xl shadow-2xl">
            <div className="text-5xl mb-8">💎</div>
            <h2 className="text-4xl font-black uppercase italic mb-6 tracking-tighter">
              Acceso Restringido
            </h2>
            <p className="text-gray-500 mb-12 text-lg italic px-10">
              Este nivel de conocimiento requiere una membresía activa.
            </p>
            <div className="grid gap-4 max-w-sm mx-auto">
              {products.map((p) => (
                <button
                  key={p.id}
                  className="w-full bg-white text-black py-5 rounded-2xl font-black uppercase text-sm tracking-widest hover:invert transition-all"
                >
                  COMPRAR {p.name} — ${p.price}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
            {/* SIDEBAR ESTILIZADO */}
            <aside className="lg:col-span-3">
              <div className="sticky top-32 space-y-6">
                <div className="bg-white/[0.03] border border-white/10 p-8 rounded-[40px] backdrop-blur-sm">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 mb-6 italic">
                    MANIFIESTO
                  </h3>
                  <p className="text-gray-400 text-sm leading-relaxed italic opacity-80">
                    {community.description}
                  </p>
                </div>
              </div>
            </aside>

            {/* FEED PRINCIPAL */}
            <div className="lg:col-span-9 space-y-12">
              <CommunityTabs>
                {(tab) => (
                  <div className="space-y-12 mt-4">
                    {tab === "feed" && (
                      <>
                        {/* EDITOR CON ESTILO */}
                        <div className="bg-[#0a0a0a] border border-white/10 p-10 rounded-[45px] shadow-2xl focus-within:border-blue-500/50 transition-all duration-500">
                          <textarea
                            className="w-full bg-transparent text-white outline-none resize-none text-2xl italic placeholder:text-gray-800 placeholder:italic"
                            placeholder="¿Qué conocimiento compartirás hoy?"
                            rows={3}
                            value={newPost}
                            onChange={(e) => setNewPost(e.target.value)}
                          />
                          <div className="flex justify-end mt-8">
                            <button
                              onClick={handleCreatePost}
                              disabled={posting || !newPost.trim()}
                              className="bg-blue-600 text-white px-12 py-4 rounded-full font-black uppercase text-xs tracking-widest disabled:opacity-10 hover:shadow-[0_0_30px_rgba(37,99,235,0.4)] transition-all active:scale-95"
                            >
                              {posting ? "TRANSMITIENDO..." : "PUBLICAR"}
                            </button>
                          </div>
                        </div>

                        {/* LISTA DE PUBLICACIONES */}
                        <div className="space-y-12">
                          {posts.map((post) => (
                            <article
                              key={post.id}
                              className="bg-[#0a0a0a] border border-white/5 p-12 rounded-[60px] hover:border-white/10 transition-all duration-500 group shadow-lg"
                            >
                              <header className="flex justify-between items-center mb-10">
                                <div className="flex items-center gap-5">
                                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center font-black text-xl text-white shadow-xl shadow-blue-900/40">
                                    {post.author?.[0]?.toUpperCase()}
                                  </div>
                                  <div>
                                    <h4 className="font-black text-lg uppercase italic tracking-tight text-white">
                                      {post.author}
                                    </h4>
                                    <span className="text-[9px] text-blue-500 font-bold tracking-[0.2em] uppercase">
                                      COLABORADOR ELITE
                                    </span>
                                  </div>
                                </div>
                                {isAdmin && (
                                  <button
                                    onClick={() => handleDeletePost(post.id)}
                                    className="text-[10px] font-black text-red-500/30 hover:text-red-500 uppercase tracking-widest transition-all p-2 bg-red-500/5 rounded-lg border border-red-500/10"
                                  >
                                    ELIMINAR POST
                                  </button>
                                )}
                              </header>

                              <p className="text-gray-200 text-2xl italic leading-[1.6] mb-12 whitespace-pre-wrap px-2">
                                {post.content}
                              </p>

                              {/* INTERACCIÓN RAYOS ⚡ */}
                              <div className="flex items-center gap-8 border-t border-white/5 pt-10">
                                <button
                                  onClick={() => handleLike(post.id)}
                                  className="flex items-center gap-3 group/bolt bg-white/[0.03] hover:bg-blue-600/10 px-6 py-3 rounded-2xl border border-white/5 hover:border-blue-500/50 transition-all"
                                >
                                  <span className="text-2xl group-hover/bolt:drop-shadow-[0_0_10px_rgba(59,130,246,1)] group-active/bolt:scale-150 transition-all duration-300">
                                    ⚡
                                  </span>
                                  <span className="font-black text-lg text-gray-500 group-hover/bolt:text-blue-400 transition-colors">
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

// --- COMPONENTE DE COMENTARIOS MEJORADO ---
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
    <div className="bg-white/[0.01] p-8 rounded-[40px] border border-white/5">
      <div className="space-y-6 mb-10">
        {comments.length > 0 ? (
          comments.map((c) => (
            <div
              key={c.id}
              className="flex justify-between items-start group/comment border-b border-white/[0.03] pb-4"
            >
              <p className="text-md italic">
                <span className="font-black text-blue-500 uppercase mr-3 tracking-tighter">
                  {c.author}
                </span>
                <span className="text-gray-400 font-medium">{c.content}</span>
              </p>
              {isAdmin && (
                <button
                  onClick={() => handleDeleteComment(c.id)}
                  className="opacity-0 group-hover/comment:opacity-100 text-[9px] font-black text-red-500 transition-opacity uppercase tracking-widest"
                >
                  ELIMINAR
                </button>
              )}
            </div>
          ))
        ) : (
          <p className="text-[10px] font-black text-gray-700 uppercase tracking-widest">
            Sin respuestas aún
          </p>
        )}
      </div>

      <div className="flex gap-3">
        <input
          className="flex-1 bg-black border border-white/10 p-4 rounded-2xl text-sm outline-none focus:border-blue-600 transition-all italic text-white"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Añadir respuesta al umbral..."
        />
        <button
          onClick={add}
          className="bg-white text-black px-8 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all shadow-lg active:scale-95"
        >
          OK
        </button>
      </div>
    </div>
  );
}
