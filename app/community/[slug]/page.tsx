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
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<any[]>([]);
  const [hasAccess, setHasAccess] = useState(false);

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar este post definitivamente?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);

    if (error) {
      alert("Error: " + error.message);
    } else {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  }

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
  }, [community, isAdmin, user]);

  async function loadPosts() {
    if (!slug) return;
    setLoadingPosts(true);
    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });
    setPosts(data || []);
    if (data) loadLikes(data);
    setLoadingPosts(false);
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
    if (!user) return alert("Debes iniciar sesión");
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId });
    if (!error) loadPosts();
  }

  async function handleDeleteCommunity() {
    if (!confirm("¿Eliminar esta comunidad para siempre?")) return;
    const res = await fetch("/api/community/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ communityId: community.id }),
    });
    if (res.ok) window.location.href = "/explore";
  }

  async function handlePurchase(product: any) {
    if (!user) return;
    const res = await fetch("/api/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: product.id,
        price: product.price,
        userId: user.id,
      }),
    });
    const data = await res.json();
    if (data.approvalUrl) window.location.href = data.approvalUrl;
  }

  if (!community)
    return (
      <main className="p-10 text-center text-gray-400 animate-pulse">
        Cargando...
      </main>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#0f172a] text-white">
      {/* Hero Section */}
      <section className="relative py-12 px-6 border-b border-white/10 bg-gradient-to-b from-blue-900/20 to-transparent">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <h1 className="text-4xl font-extrabold tracking-tight mb-2">
              {community.title}
            </h1>
            <p className="text-gray-400 text-lg max-w-xl">
              {community.description}
            </p>
            {community.is_premium && (
              <span className="mt-3 px-3 py-1 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-full text-xs font-bold uppercase tracking-wider inline-block">
                ✨ Premium
              </span>
            )}
          </div>

          {(isAdmin || user?.id === community.owner_id) && (
            <div className="flex gap-3">
              <Link href="/creator/products">
                <button className="bg-blue-600 hover:bg-blue-500 transition-colors px-5 py-2 rounded-xl font-bold flex items-center gap-2 text-sm shadow-lg shadow-blue-900/20">
                  💰 Configurar Precio
                </button>
              </Link>
              <button
                onClick={handleDeleteCommunity}
                className="bg-red-500/10 hover:bg-red-500 hover:text-white text-red-500 border border-red-500/20 transition-all px-5 py-2 rounded-xl font-bold text-sm"
              >
                🗑️ Eliminar
              </button>
            </div>
          )}
        </div>
      </section>

      {locked ? (
        <section className="py-20 px-6">
          <div className="max-w-lg mx-auto bg-[#1e293b] p-8 rounded-3xl border border-white/5 shadow-2xl text-center">
            <div className="w-16 h-16 bg-blue-500/20 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl">
              🔒
            </div>
            <h2 className="text-2xl font-bold mb-3">
              {t.lockedTitle || "Contenido Exclusivo"}
            </h2>
            <p className="text-gray-400 mb-8">
              Únete a esta comunidad para acceder a todo el contenido y
              participar en el feed.
            </p>

            <div className="grid gap-4">
              {products.length > 0 ? (
                products.map((product) => (
                  <div
                    key={product.id}
                    className="bg-[#0f172a] p-5 rounded-2xl border border-blue-500/30 hover:border-blue-500 transition-colors group"
                  >
                    <h3 className="font-bold text-lg mb-1">{product.name}</h3>
                    <button
                      className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-xl text-white font-bold transition-transform active:scale-95 mt-3"
                      onClick={() => handlePurchase(product)}
                    >
                      Suscribirse por ${product.price}
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-amber-500 text-sm italic">
                  Próximamente habrá suscripciones disponibles.
                </p>
              )}
            </div>
          </div>
        </section>
      ) : (
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 py-8 px-6">
          {/* Sidebar */}
          <aside className="lg:w-1/4">
            <div className="sticky top-8 space-y-6">
              <div className="bg-[#1e293b] p-6 rounded-2xl border border-white/5">
                <h3 className="font-bold text-sm uppercase tracking-widest text-gray-500 mb-4">
                  Sobre nosotros
                </h3>
                <p className="text-gray-300 text-sm leading-relaxed">
                  {community.description}
                </p>
              </div>
            </div>
          </aside>

          {/* Feed Section */}
          <section className="lg:w-3/4">
            <CommunityTabs>
              {(tab) => {
                if (tab === "feed") {
                  return (
                    <div className="space-y-6">
                      {/* Editor */}
                      <div className="bg-[#1e293b] p-5 rounded-2xl border border-white/5 shadow-inner focus-within:border-blue-500/50 transition-colors">
                        <textarea
                          className="w-full bg-transparent text-white outline-none resize-none min-h-[100px] placeholder:text-gray-600"
                          placeholder="Comparte algo con la comunidad..."
                          value={newPost}
                          onChange={(e) => setNewPost(e.target.value)}
                        />
                        <div className="flex justify-end pt-3 border-t border-white/5">
                          <button
                            className="bg-blue-600 hover:bg-blue-500 px-6 py-2 rounded-full text-white font-bold disabled:opacity-50 transition-all active:scale-95"
                            onClick={handleCreatePost}
                            disabled={posting || !newPost.trim()}
                          >
                            {posting ? "..." : "Publicar ahora"}
                          </button>
                        </div>
                      </div>

                      {/* Posts List */}
                      <div className="space-y-4">
                        {posts.map((post) => (
                          <article
                            key={post.id}
                            className="bg-[#1e293b] rounded-2xl border border-white/5 overflow-hidden transition-all hover:border-white/10"
                          >
                            <div className="p-6">
                              <header className="flex justify-between items-center mb-5">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-black text-sm">
                                    {post.author?.[0]?.toUpperCase()}
                                  </div>
                                  <div>
                                    <p className="font-bold text-gray-100">
                                      {post.author}
                                    </p>
                                    <p className="text-[10px] text-gray-500 uppercase font-medium">
                                      Miembro de la comunidad
                                    </p>
                                  </div>
                                </div>
                                {isAdmin && (
                                  <button
                                    onClick={() => handleDeletePost(post.id)}
                                    className="text-red-400 hover:text-red-300 text-[11px] font-bold px-3 py-1 rounded-lg border border-red-400/20 hover:bg-red-400/10 transition-colors"
                                  >
                                    ELIMINAR POST
                                  </button>
                                )}
                              </header>

                              <p className="text-gray-300 leading-relaxed mb-6 whitespace-pre-wrap">
                                {post.content}
                              </p>

                              <div className="flex items-center gap-4 py-3 border-y border-white/5">
                                <button
                                  onClick={() => handleLike(post.id)}
                                  className="flex items-center gap-2 group"
                                >
                                  <span className="text-xl group-hover:scale-125 transition-transform drop-shadow-sm">
                                    ❤️
                                  </span>
                                  <span className="text-sm font-bold text-gray-400 group-hover:text-white transition-colors">
                                    {likes[post.id] || 0}
                                  </span>
                                </button>
                              </div>

                              <Comments postId={post.id} isAdmin={isAdmin} />
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  );
                }
                return (
                  <div className="p-20 text-center text-gray-500 font-medium">
                    ✨ Contenido próximamente
                  </div>
                );
              }}
            </CommunityTabs>
          </section>
        </div>
      )}
    </main>
  );
}

function Comments({ postId, isAdmin }: { postId: string; isAdmin: boolean }) {
  const { user, isLoading } = useAuth();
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
  }, [postId, isLoading]);

  async function add() {
    if (!newComment.trim() || !user) return;
    const name =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";
    const { data, error } = await supabase
      .from("comments")
      .insert({ post_id: postId, content: newComment, author: name })
      .select()
      .single();
    if (!error && data) {
      setComments((prev) => [...prev, data]);
      setNewComment("");
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!confirm("¿Borrar?")) return;
    const res = await fetch("/api/comments/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId }),
    });
    if (res.ok) setComments((prev) => prev.filter((c) => c.id !== commentId));
  }

  if (isLoading)
    return <div className="text-[10px] text-gray-600 p-2">...</div>;

  return (
    <div className="mt-5 space-y-4">
      <div className="space-y-3">
        {comments.map((c) => (
          <div key={c.id} className="flex justify-between items-start group">
            <div className="text-sm bg-[#0f172a]/50 p-3 rounded-2xl rounded-tl-none border border-white/5">
              <span className="font-bold text-blue-400 mr-2">{c.author}</span>
              <span className="text-gray-300">{c.content}</span>
            </div>
            {isAdmin && (
              <button
                onClick={() => handleDeleteComment(c.id)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 text-[9px] font-black uppercase ml-2"
              >
                X
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-2 bg-[#0f172a] p-1.5 rounded-2xl border border-white/5 focus-within:border-blue-500/30 transition-colors">
        <input
          className="flex-1 px-4 py-2 bg-transparent text-sm outline-none placeholder:text-gray-600"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Escribe un comentario..."
        />
        <button
          onClick={add}
          className="bg-blue-600/10 hover:bg-blue-600 text-blue-500 hover:text-white px-4 py-2 rounded-xl text-xs font-bold transition-all"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
