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
    if (!newPost.trim() || !user) return;
    setPosting(true);
    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";
    const { error } = await supabase.from("posts").insert({
      community_id: community.id,
      community_slug: slug,
      content: newPost,
      author: authorName,
    });
    if (!error) {
      setNewPost("");
      loadPosts(community.id);
    }
    setPosting(false);
  }

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar este post?")) return;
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
      <div className="p-20 text-white animate-pulse font-black uppercase text-center">
        Invocando...
      </div>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white pb-20 pt-28">
      <div className="max-w-6xl mx-auto px-6">
        {/* HEADER DE COMUNIDAD */}
        <section className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-16 border-b border-white/5 pb-12">
          <div>
            <h1 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter leading-none mb-4">
              {community.title}
            </h1>
            <p className="text-gray-400 text-lg italic max-w-xl">
              {community.description}
            </p>
          </div>

          {(isAdmin || user?.id === community.owner_id) && (
            <div className="flex gap-3">
              <Link
                href="/creator/products"
                className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-500 transition-all"
              >
                💰 Precio
              </Link>
              <button
                onClick={() => {}}
                className="bg-red-600/20 text-red-500 border border-red-500/20 px-6 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-red-600 hover:text-white transition-all"
              >
                🗑️ Borrar
              </button>
            </div>
          )}
        </section>

        {locked ? (
          <div className="max-w-xl mx-auto text-center py-20 bg-white/[0.02] border border-white/10 rounded-[50px]">
            <h2 className="text-3xl font-black uppercase italic mb-6">
              Acceso Restringido
            </h2>
            <p className="text-gray-500 mb-8 italic">
              Necesitas ser parte del umbral para ver esto.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* SIDEBAR */}
            <aside className="lg:col-span-3">
              <div className="bg-white/5 border border-white/10 p-8 rounded-[40px]">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-4 italic">
                  Sobre nosotros
                </h3>
                <p className="text-gray-400 text-sm leading-relaxed italic">
                  {community.description}
                </p>
              </div>
            </aside>

            {/* FEED */}
            <div className="lg:col-span-9">
              <CommunityTabs>
                {(tab) => (
                  <div className="space-y-8">
                    {tab === "feed" && (
                      <>
                        {/* EDITOR */}
                        <div className="bg-[#0a0a0a] border border-white/10 p-8 rounded-[40px] mb-10">
                          <textarea
                            className="w-full bg-transparent text-white outline-none resize-none text-xl italic"
                            placeholder="Comparte conocimiento..."
                            rows={3}
                            value={newPost}
                            onChange={(e) => setNewPost(e.target.value)}
                          />
                          <div className="flex justify-end mt-4">
                            <button
                              onClick={handleCreatePost}
                              className="bg-blue-600 text-white px-10 py-3 rounded-full font-black uppercase text-[10px] tracking-widest"
                            >
                              Publicar
                            </button>
                          </div>
                        </div>

                        {/* POSTS CON RAYOS ⚡ */}
                        {posts.map((post) => (
                          <article
                            key={post.id}
                            className="bg-[#0a0a0a] border border-white/5 p-10 rounded-[50px] hover:border-white/10 transition-all"
                          >
                            <header className="flex justify-between items-center mb-6">
                              <span className="font-black text-sm uppercase italic text-blue-400 tracking-tight">
                                {post.author}
                              </span>
                              {isAdmin && (
                                <button
                                  onClick={() => handleDeletePost(post.id)}
                                  className="text-[9px] font-black text-red-500/40 hover:text-red-500 uppercase tracking-widest"
                                >
                                  Eliminar Post
                                </button>
                              )}
                            </header>

                            <p className="text-gray-200 text-xl italic leading-relaxed mb-8 whitespace-pre-wrap">
                              {post.content}
                            </p>

                            {/* BOTÓN DE RAYO ⚡ */}
                            <div className="flex items-center gap-4 border-t border-white/5 pt-6">
                              <button
                                onClick={() => handleLike(post.id)}
                                className="flex items-center gap-2 group bg-white/[0.03] hover:bg-blue-600/10 px-5 py-2 rounded-2xl border border-white/5 hover:border-blue-500/50 transition-all"
                              >
                                <span className="text-xl group-hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.8)] transition-all">
                                  ⚡
                                </span>
                                <span className="font-black text-sm text-gray-500 group-hover:text-blue-400">
                                  {likes[post.id] || 0}
                                </span>
                              </button>
                            </div>

                            <div className="mt-8">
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

  async function handleDeleteComment(commentId: string) {
    if (!confirm("¿Borrar comentario?")) return;
    const { error } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId);
    if (!error) setComments((prev) => prev.filter((c) => c.id !== commentId));
  }

  return (
    <div className="space-y-4">
      {comments.map((c) => (
        <div key={c.id} className="flex justify-between items-start">
          <p className="text-sm italic">
            <span className="font-black text-blue-500 uppercase mr-2">
              {c.author}:
            </span>
            <span className="text-gray-400">{c.content}</span>
          </p>
          {isAdmin && (
            <button
              onClick={() => handleDeleteComment(c.id)}
              className="text-[9px] font-black text-red-500/40 hover:text-red-500 uppercase"
            >
              Eliminar
            </button>
          )}
        </div>
      ))}
      <div className="flex gap-2 mt-4">
        <input
          className="flex-1 bg-black border border-white/10 p-3 rounded-2xl text-xs outline-none italic"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Responder..."
        />
        <button
          onClick={add}
          className="bg-white text-black px-4 py-2 rounded-xl text-[10px] font-black uppercase"
        >
          Ok
        </button>
      </div>
    </div>
  );
}
