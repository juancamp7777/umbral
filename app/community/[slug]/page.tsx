"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import CommunityTabs from "../components/CommunityTabs";
import CreatePost from "@/components/CreatePost";

export default function CommunityPage() {
  const params = useParams();
  const slug =
    (Array.isArray(params.slug) ? params.slug[0] : params.slug) || "";
  const { user, isAdmin } = useAuth();
  const { t } = useLang();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<any[]>([]);
  const [hasAccess, setHasAccess] = useState(false);

  // --- LÓGICA DE DATOS (Mantenida) ---
  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar este post definitivamente?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (error) alert("Error: " + error.message);
    else setPosts((prev) => prev.filter((p) => p.id !== postId));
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
  async function handlePurchase(product: any) {
    if (!user) return alert("Debes iniciar sesión para comprar");
    try {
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
      if (data.approvalUrl) {
        window.location.href = data.approvalUrl;
      } else {
        alert("No se pudo generar la orden de pago");
      }
    } catch (err) {
      alert("Hubo un error al procesar el pago");
    }
  }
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

  async function handleLike(postId: string) {
    if (!user) return alert("Debes iniciar sesión");
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId });
    if (!error) loadPosts();
  }

  if (!community)
    return (
      <main className="flex h-screen items-center justify-center bg-[#050505] text-white">
        Cargando Umbral...
      </main>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white">
      {/* 1. HERO DE COMUNIDAD (Rediseñado) */}
      <div className="relative border-b border-white/5 bg-gradient-to-b from-blue-600/10 to-transparent pt-12 pb-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-end gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-4xl font-black tracking-tight">
                {community.title}
              </h1>
              {community.is_premium && (
                <span className="bg-blue-600/20 text-blue-400 text-[10px] font-black uppercase px-2 py-1 rounded-md border border-blue-500/30">
                  Premium
                </span>
              )}
            </div>
            <p className="text-gray-400 max-w-xl">{community.description}</p>
          </div>

          {(isAdmin || user?.id === community.owner_id) && (
            <div className="flex gap-3">
              <Link
                href="/creator/products"
                className="bg-white/5 hover:bg-white/10 text-white px-4 py-2 rounded-xl text-sm font-bold border border-white/10 transition-all"
              >
                💰 Configurar Precio
              </Link>
              <button className="bg-red-500/10 hover:bg-red-500/20 text-red-500 px-4 py-2 rounded-xl text-sm font-bold border border-red-500/20 transition-all">
                🗑️ Borrar
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {locked ? (
          /* 2. VISTA BLOQUEADA (Muro de Pago Pro) */
          <div className="max-w-4xl mx-auto py-20 px-6">
            <div className="relative overflow-hidden bg-white/[0.02] border border-white/10 rounded-[50px] p-12 text-center backdrop-blur-3xl shadow-2xl">
              {/* Efecto de luz interna */}
              <div className="absolute -top-24 -left-24 h-64 w-64 bg-blue-600/20 blur-[80px] rounded-full" />

              <div className="relative z-10">
                <div className="inline-flex items-center justify-center h-20 w-20 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 shadow-2xl shadow-blue-600/40 mb-8 transform -rotate-6">
                  <span className="text-3xl">💎</span>
                </div>

                <h2 className="text-4xl md:text-5xl font-black tracking-tighter mb-4 italic">
                  Acceso Exclusivo
                </h2>
                <p className="text-gray-400 text-lg max-w-md mx-auto mb-12">
                  Estás a un paso de entrar a una de las mentes más brillantes
                  de Umbral. Elige tu pase de entrada:
                </p>

                <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto text-left">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="group relative bg-[#0a0a0a] border border-white/5 p-8 rounded-[40px] hover:border-blue-500/50 transition-all shadow-xl hover:shadow-blue-600/10"
                    >
                      <h4 className="text-sm font-black text-gray-500 uppercase tracking-widest mb-1">
                        {product.name}
                      </h4>
                      <div className="flex items-baseline gap-1 mb-6">
                        <span className="text-3xl font-black text-white">
                          ${product.price}
                        </span>
                        <span className="text-gray-600 text-xs font-bold">
                          / Único pago
                        </span>
                      </div>

                      <button
                        onClick={() => handlePurchase(product)}
                        className="w-full bg-blue-600 group-hover:bg-blue-500 text-white py-4 rounded-2xl font-black text-sm transition-all shadow-lg shadow-blue-600/20 active:scale-95"
                      >
                        Desbloquear Ahora
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* 3. LAYOUT DE CONTENIDO (Feed + Sidebar) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Sidebar Izquierda: Info */}
            <aside className="hidden lg:block lg:col-span-3 space-y-6">
              <div className="bg-white/5 border border-white/10 p-6 rounded-3xl">
                <h4 className="text-xs font-black uppercase tracking-widest text-gray-500 mb-4">
                  Sobre nosotros
                </h4>
                <p className="text-sm text-gray-300 leading-relaxed">
                  {community.description}
                </p>
              </div>
              <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 border border-white/10 p-6 rounded-3xl text-center">
                <p className="text-xs font-bold text-blue-300">¿Eres nuevo?</p>
                <p className="text-[10px] text-gray-400 mt-1">
                  Recuerda seguir las normas de la comunidad.
                </p>
              </div>
            </aside>

            {/* Feed Central */}
            <div className="lg:col-span-9 space-y-8">
              <CommunityTabs>
                {(tab) => {
                  if (tab === "feed") {
                    return (
                      <div className="space-y-10">
                        <div className="bg-white/5 p-2 rounded-[32px] border border-white/5">
                          <CreatePost
                            communitySlug={slug}
                            user={user}
                            onPostCreated={loadPosts}
                          />
                        </div>

                        {loadingPosts ? (
                          <div className="text-center py-20 text-gray-500 animate-pulse">
                            Cargando conversaciones...
                          </div>
                        ) : (
                          posts.map((post) => (
                            <article
                              key={post.id}
                              className="bg-[#0a0a0a] border border-white/5 p-8 rounded-[40px] hover:border-white/10 transition-all group"
                            >
                              <header className="flex justify-between items-center mb-8">
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-black shadow-lg shadow-blue-600/20">
                                    {post.author?.[0]?.toUpperCase()}
                                  </div>
                                  <div>
                                    <h4 className="font-black text-white">
                                      {post.author}
                                    </h4>
                                    <span className="text-[10px] text-blue-400 font-black uppercase tracking-widest">
                                      Miembro Verificado
                                    </span>
                                  </div>
                                </div>
                                {isAdmin && (
                                  <button
                                    onClick={() => handleDeletePost(post.id)}
                                    className="text-[10px] font-black text-gray-600 hover:text-red-500 transition-colors uppercase"
                                  >
                                    Borrar
                                  </button>
                                )}
                              </header>

                              <div className="text-gray-300 text-lg leading-relaxed mb-8 px-2 whitespace-pre-wrap font-medium">
                                {post.content}
                              </div>

                              <div className="flex items-center gap-4 border-t border-white/5 pt-6">
                                <button
                                  onClick={() => handleLike(post.id)}
                                  className="flex items-center gap-2 bg-white/5 hover:bg-blue-600 hover:text-white px-5 py-2 rounded-full transition-all text-sm font-bold text-gray-400 border border-white/5"
                                >
                                  ⚡ {likes[post.id] || 0}
                                </button>
                              </div>

                              <div className="mt-8 bg-white/[0.02] rounded-3xl p-4">
                                <Comments postId={post.id} isAdmin={isAdmin} />
                              </div>
                            </article>
                          ))
                        )}
                      </div>
                    );
                  }
                  return (
                    <div className="py-20 text-center text-gray-600 font-bold">
                      Esta sección estará disponible pronto.
                    </div>
                  );
                }}
              </CommunityTabs>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

// COMPONENTE DE COMENTARIOS (Estilizado)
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
  }, [postId]);

  async function add() {
    if (!newComment.trim() || !user) return;
    const name =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";
    const { data } = await supabase
      .from("comments")
      .insert({ post_id: postId, content: newComment, author: name })
      .select()
      .single();
    if (data) {
      setComments((prev) => [...prev, data]);
      setNewComment("");
    }
  }

  if (isLoading) return null;

  return (
    <div className="space-y-4">
      {comments.map((c) => (
        <div key={c.id} className="flex justify-between items-center group">
          <p className="text-sm">
            <span className="font-black text-blue-400 mr-2">{c.author}</span>
            <span className="text-gray-400">{c.content}</span>
          </p>
        </div>
      ))}
      <div className="flex gap-2 mt-4">
        <input
          className="flex-1 bg-black border border-white/10 p-3 rounded-2xl text-xs outline-none focus:border-blue-600 transition-all"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Responder..."
        />
        <button
          onClick={add}
          className="bg-white text-black px-4 py-2 rounded-2xl text-xs font-black hover:bg-gray-200 transition-all"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
