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

  const loadPosts = useCallback(async (communitySlug: string) => {
    setLoadingPosts(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", communitySlug)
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

  async function handleCreatePost() {
    if (!newPost.trim() || !user || !community) return;
    setPosting(true);
    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";

    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      content: newPost,
      author: authorName,
      title: "Post de " + authorName,
    });

    if (error) {
      alert("Error: " + error.message);
    } else {
      setNewPost("");
      loadPosts(slug);
    }
    setPosting(false);
  }

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  async function handleLike(postId: string) {
    if (!user) return alert("Inicia sesión para dar energía");
    // Verificamos si ya existe el like para evitar duplicados si tu DB tiene restricción
    const { error } = await supabase.from("post_likes").insert({
      post_id: postId,
      user_id: user.id,
    });

    if (!error) {
      loadPosts(slug);
    }
  }

  if (!community)
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <div className="text-blue-500 font-bold tracking-widest animate-pulse">
          CARGANDO UMBRAL...
        </div>
      </div>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white pb-20 pt-24">
      <div className="max-w-6xl mx-auto px-6">
        {/* HEADER LIMPIO Y PROPORCIONAL */}
        <header className="flex flex-col md:flex-row justify-between items-center bg-white/[0.02] border border-white/5 p-10 rounded-[32px] mb-12 shadow-2xl">
          <div className="text-center md:text-left">
            <h1 className="text-4xl md:text-6xl font-black uppercase italic tracking-tighter mb-2">
              {community.title}
            </h1>
            <p className="text-gray-400 italic text-lg">
              {community.description}
            </p>
          </div>
          {(isAdmin || user?.id === community.owner_id) && (
            <div className="flex gap-3 mt-6 md:mt-0">
              <Link
                href="/creator/products"
                className="bg-blue-600 px-6 py-3 rounded-xl font-bold uppercase text-[10px] tracking-widest hover:bg-blue-500 transition-all shadow-lg shadow-blue-600/20"
              >
                💰 Precio
              </Link>
              <button className="bg-red-900/20 text-red-500 border border-red-500/20 px-6 py-3 rounded-xl font-bold uppercase text-[10px] tracking-widest hover:bg-red-600 hover:text-white transition-all">
                BORRAR
              </button>
            </div>
          )}
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* COLUMNA IZQUIERDA: INFO */}
          <aside className="lg:col-span-3">
            <div className="bg-white/[0.03] border border-white/10 p-6 rounded-[24px] sticky top-28">
              <h3 className="text-blue-500 font-black text-[10px] uppercase tracking-[0.2em] mb-4">
                Manifiesto
              </h3>
              <p className="text-gray-400 text-sm italic leading-relaxed">
                {community.description}
              </p>
            </div>
          </aside>

          {/* COLUMNA DERECHA: FEED */}
          <div className="lg:col-span-9">
            <CommunityTabs>
              {(tab) => (
                <div className="mt-2">
                  {tab === "feed" && (
                    <div className="space-y-8">
                      {/* EDITOR DE POSTS REAL */}
                      <div className="bg-[#0a0a0a] border border-white/10 p-6 rounded-[24px] focus-within:border-blue-500/50 transition-all">
                        <textarea
                          className="w-full bg-transparent text-white outline-none resize-none text-lg italic placeholder:text-gray-700"
                          placeholder="Escribe en el umbral..."
                          rows={2}
                          value={newPost}
                          onChange={(e) => setNewPost(e.target.value)}
                        />
                        <div className="flex justify-end mt-4">
                          <button
                            onClick={handleCreatePost}
                            disabled={posting || !newPost.trim()}
                            className="bg-blue-600 text-white px-8 py-2 rounded-full font-black uppercase text-[10px] tracking-widest disabled:opacity-20 hover:scale-105 transition-all"
                          >
                            {posting ? "..." : "Publicar"}
                          </button>
                        </div>
                      </div>

                      {/* FEED DE POSTS */}
                      <div className="space-y-6">
                        {posts.map((post) => (
                          <article
                            key={post.id}
                            className="bg-[#0c0c0c] border border-white/[0.05] p-8 rounded-[32px] hover:border-white/10 transition-all group"
                          >
                            <div className="flex justify-between items-start mb-6">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-blue-600/20 flex items-center justify-center font-black text-blue-500 border border-blue-500/20">
                                  {post.author?.[0]?.toUpperCase()}
                                </div>
                                <span className="font-black text-xs uppercase italic tracking-widest text-white/90">
                                  {post.author}
                                </span>
                              </div>
                              {isAdmin && (
                                <button
                                  onClick={() => handleDeletePost(post.id)}
                                  className="text-[9px] font-black text-red-500/40 hover:text-red-500 uppercase transition-colors bg-red-500/5 px-3 py-1 rounded-lg border border-red-500/10"
                                >
                                  Eliminar
                                </button>
                              )}
                            </div>

                            <p className="text-gray-300 text-lg leading-relaxed mb-8 italic">
                              {post.content}
                            </p>

                            {/* BOTÓN DE RAYO ⚡ */}
                            <div className="flex items-center gap-4 border-t border-white/5 pt-6">
                              <button
                                onClick={() => handleLike(post.id)}
                                className="flex items-center gap-2 bg-white/[0.04] hover:bg-blue-600/20 px-4 py-2 rounded-xl border border-white/5 hover:border-blue-500/40 transition-all group/bolt"
                              >
                                <span className="text-lg group-hover/bolt:drop-shadow-[0_0_8px_rgba(59,130,246,1)] transition-all">
                                  ⚡
                                </span>
                                <span className="font-black text-sm text-gray-500 group-hover/bolt:text-blue-400">
                                  {likes[post.id] || 0}
                                </span>
                              </button>
                            </div>

                            <div className="mt-8">
                              <Comments postId={post.id} isAdmin={isAdmin} />
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CommunityTabs>
          </div>
        </div>
      </div>
    </main>
  );
}

// --- COMENTARIOS ---
function Comments({ postId, isAdmin }: { postId: string; isAdmin: boolean }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");

  const loadComments = useCallback(async () => {
    const { data } = await supabase
      .from("comments")
      .select("*")
      .eq("post_id", postId)
      .order("created_at");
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
    <div className="bg-black/40 p-6 rounded-[24px] border border-white/5">
      <div className="space-y-4 mb-6">
        {comments.map((c) => (
          <div
            key={c.id}
            className="flex justify-between text-sm italic border-b border-white/[0.02] pb-2"
          >
            <p>
              <span className="font-black text-blue-500 uppercase mr-2 text-[10px] tracking-tighter">
                {c.author}:
              </span>
              <span className="text-gray-400">{c.content}</span>
            </p>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          className="flex-1 bg-black border border-white/10 p-3 rounded-xl text-xs outline-none text-white italic"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Responder..."
        />
        <button
          onClick={add}
          className="bg-white text-black px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all"
        >
          Ok
        </button>
      </div>
    </div>
  );
}
