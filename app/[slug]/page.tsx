"use client";

export const dynamic = "force-dynamic";

import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";

/**
 * UMBRAL CORE - COMPONENTE MAESTRO DEFINITIVO
 * Sin errores de tipos y con diseño Premium Dark
 */
export default function CommunityPage() {
  const params = useParams();
  const router = useRouter();
  const slug =
    (Array.isArray(params?.slug) ? params.slug[0] : params?.slug) || "";

  // Extraemos solo lo que existe con seguridad en useAuth
  const { user, isAdmin } = useAuth();
  const { t } = useLang();

  // --- ESTADOS DE DATOS ---
  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [activeTab, setActiveTab] = useState("feed");
  const [userRole, setUserRole] = useState("INVITADO");

  // --- ESTADOS DE INTERACCIÓN ---
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [hasAccess, setHasAccess] = useState(false);
  const [products, setProducts] = useState<any[]>([]);

  // Configuración de Navegación Interna (Botones reales)
  const tabs = [
    { id: "feed", label: "FEED", icon: "⚡" },
    { id: "eventos", label: "EVENTOS", icon: "🗓️" },
    { id: "recursos", label: "RECURSOS", icon: "📂" },
    { id: "miembros", label: "MIEMBROS", icon: "👥" },
  ];

  // --- LÓGICA DE IDENTIFICACIÓN DE ROL ---
  useEffect(() => {
    if (!user) {
      setUserRole("INVITADO");
      return;
    }
    if (isAdmin) {
      setUserRole("SISTEMA ADMIN");
    } else if (community && user.id === community.owner_id) {
      setUserRole("CREADOR");
    } else {
      setUserRole("MIEMBRO");
    }
  }, [user, isAdmin, community]);

  // --- CARGAR LIKES (RAYOS ⚡) ---
  const loadLikes = async (postsData: any[]) => {
    const ids = postsData.map((p) => p.id);
    if (ids.length === 0) return;

    const { data, error } = await supabase
      .from("post_likes")
      .select("post_id")
      .in("post_id", ids);

    if (!error && data) {
      const count: Record<string, number> = {};
      data.forEach((l) => {
        count[l.post_id] = (count[l.post_id] || 0) + 1;
      });
      setLikes(count);
    }
  };

  // --- CARGAR POSTS (VINCULADO POR SLUG) ---
  const loadPosts = useCallback(async (communitySlug: string) => {
    setLoadingPosts(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", communitySlug)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setPosts(data);
      await loadLikes(data);
    }
    setLoadingPosts(false);
  }, []);

  // --- CARGAR DATOS DE LA COMUNIDAD ---
  useEffect(() => {
    async function loadInitialData() {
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
    loadInitialData();
  }, [slug, user, isAdmin, loadPosts]);

  // --- ACCIÓN: CREAR POST ---
  async function handleCreatePost() {
    if (!newPost.trim() || !user || !community) return;
    setPosting(true);

    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Iniciado";

    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      content: newPost,
      author: authorName,
      title: "Transmisión",
    });

    if (error) {
      alert("Error: " + error.message);
    } else {
      setNewPost("");
      await loadPosts(slug);
    }
    setPosting(false);
  }

  // --- ACCIÓN: DAR LIKE (RAYO ⚡) ---
  async function handleLike(postId: string) {
    if (!user) return alert("Inicia sesión para enviar energía");

    // Reacción inmediata en UI
    setLikes((prev) => ({ ...prev, [postId]: (prev[postId] || 0) + 1 }));

    const { error } = await supabase.from("post_likes").insert({
      post_id: postId,
      user_id: user.id,
    });

    if (error) {
      // Si ya existe (Unique constraint), hacemos toggle: borrar like
      if (error.code === "23505" || error.message.includes("unique")) {
        await supabase
          .from("post_likes")
          .delete()
          .match({ post_id: postId, user_id: user.id });

        setLikes((prev) => ({
          ...prev,
          [postId]: Math.max(0, (prev[postId] || 0) - 1),
        }));
      }
    }
  }

  // --- ACCIÓN: ELIMINAR POST (ADMIN) ---
  async function handleDeletePost(postId: string) {
    if (!confirm("¿Purgar este post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  // --- CERRAR SESIÓN ---
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  if (!community)
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <div className="text-blue-500 font-black tracking-[1em] animate-pulse uppercase text-xs">
          INVOCANDO...
        </div>
      </div>
    );

  const isLocked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white pt-10 pb-32 selection:bg-blue-500/30 font-sans">
      <div className="flex justify-end mb-12 items-center gap-4">
        {!user ? (
          <Link
            href="/login"
            className="bg-blue-600 hover:bg-blue-400 text-white px-10 py-4 rounded-full font-black uppercase text-[10px] tracking-[0.25em] shadow-[0_0_30px_rgba(37,99,235,0.4)] border border-blue-400/50 transition-all hover:scale-105 active:scale-95"
          >
            ⚡ INGRESAR AL UMBRAL
          </Link>
        ) : (
          <div className="flex items-center gap-4">
            {/* BOTÓN CREATOR PRODUCTS */}
            {(isAdmin || user?.id === community?.owner_id) && (
              <Link
                href="/creator/products"
                className="bg-white/5 hover:bg-white/10 text-white border border-white/10 px-6 py-3 rounded-2xl font-black uppercase text-[9px] tracking-[0.2em] transition-all flex items-center gap-2"
              >
                💎 PRODUCTOS
              </Link>
            )}

            {/* PERFIL Y ROL */}
            <div className="flex items-center gap-5 bg-white/[0.03] border border-white/10 px-6 py-3 rounded-2xl backdrop-blur-xl">
              <div className="flex flex-col items-end">
                <span
                  className={`text-[9px] font-black tracking-[0.3em] uppercase ${
                    isAdmin
                      ? "text-red-500"
                      : userRole === "CREADOR"
                        ? "text-yellow-500"
                        : "text-blue-400"
                  }`}
                >
                  {userRole}
                </span>
                <span className="text-[10px] italic text-gray-500 lowercase opacity-70">
                  {user.email}
                </span>
              </div>

              {/* BOTÓN SALIR */}
              <button
                onClick={handleLogout}
                className="bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white w-10 h-10 rounded-xl transition-all flex items-center justify-center border border-red-500/20 group"
                title="Cerrar Sesión"
              >
                <span className="text-sm font-black group-hover:scale-110 transition-transform">
                  OFF
                </span>
              </button>
            </div>
          </div>
        )}

        {/* --- HEADER DE COMUNIDAD --- */}
        <section className="mb-16 border-b border-white/5 pb-16 relative">
          <div className="flex flex-col md:flex-row justify-between items-end gap-8">
            <div className="max-w-3xl">
              <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-[0.85] mb-6 drop-shadow-2xl">
                {community.title}
              </h1>
              <p className="text-gray-400 text-xl italic leading-relaxed border-l-4 border-blue-600 pl-8">
                {community.description}
              </p>
            </div>

            {(isAdmin || user?.id === community.owner_id) && (
              <div className="flex gap-4">
                <Link
                  href="/creator/products"
                  className="bg-white text-black px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-600 hover:text-white transition-all shadow-xl active:scale-95"
                >
                  💰 PRECIOS
                </Link>
                <button className="bg-red-600/10 text-red-500 border border-red-500/20 px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-red-600 hover:text-white transition-all">
                  ELIMINAR
                </button>
              </div>
            )}
          </div>
        </section>

        {/* --- TABS DE NAVEGACIÓN (BOTONES REALES CON DISEÑO) --- */}
        <nav className="flex flex-wrap gap-4 mb-16 p-2 bg-white/[0.02] rounded-[28px] border border-white/5 w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-black uppercase text-[11px] tracking-[0.2em] transition-all duration-300 border ${
                activeTab === tab.id
                  ? "bg-blue-600 border-blue-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)] scale-105"
                  : "bg-transparent border-transparent text-gray-500 hover:text-white hover:bg-white/5"
              }`}
            >
              <span className="text-sm">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        {isLocked ? (
          <div className="max-w-3xl mx-auto text-center py-32 bg-white/[0.02] border border-white/10 rounded-[60px]">
            <div className="text-6xl mb-8">💎</div>
            <h2 className="text-4xl font-black uppercase italic mb-6">
              Acceso Restringido
            </h2>
            <p className="text-gray-500 mb-12 italic text-lg px-8">
              Este conocimiento está reservado para miembros premium del Umbral.
            </p>
            <div className="grid gap-4 max-w-sm mx-auto px-6">
              {products.map((p) => (
                <button
                  key={p.id}
                  className="bg-white text-black py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 hover:text-white transition-all"
                >
                  COMPRAR {p.name} — ${p.price}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
            {/* --- FEED DE CONTENIDO --- */}
            <div className="lg:col-span-8 space-y-12">
              {activeTab === "feed" && (
                <>
                  {/* EDITOR PREMIUM */}
                  <div className="bg-[#0a0a0a] border border-white/10 p-10 rounded-[45px] shadow-2xl focus-within:border-blue-500/50 transition-all duration-500">
                    <textarea
                      className="w-full bg-transparent text-white outline-none resize-none text-2xl italic placeholder:text-gray-800"
                      placeholder="Escribe tu legado..."
                      rows={3}
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                    />
                    <div className="flex justify-end mt-8">
                      <button
                        onClick={handleCreatePost}
                        disabled={posting || !newPost.trim()}
                        className="bg-blue-600 text-white px-12 py-4 rounded-full font-black uppercase text-[10px] tracking-widest disabled:opacity-20 hover:shadow-[0_0_30px_rgba(37,99,235,0.4)] transition-all"
                      >
                        {posting ? "..." : "PUBLICAR"}
                      </button>
                    </div>
                  </div>

                  {/* LISTA DE POSTS */}
                  <div className="space-y-12">
                    {posts.length === 0 ? (
                      <div className="py-20 text-center text-gray-700 italic font-black uppercase tracking-widest text-[10px]">
                        El umbral está en silencio
                      </div>
                    ) : (
                      posts.map((post) => (
                        <article
                          key={post.id}
                          className="bg-[#0a0a0a] border border-white/5 p-12 rounded-[60px] hover:border-white/10 transition-all duration-700 shadow-xl"
                        >
                          <header className="flex justify-between items-center mb-10">
                            <div className="flex items-center gap-5">
                              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center font-black text-xl text-white">
                                {post.author?.[0]?.toUpperCase()}
                              </div>
                              <div>
                                <h4 className="font-black text-lg uppercase italic tracking-tight">
                                  {post.author}
                                </h4>
                                <span className="text-[9px] text-blue-500 font-bold tracking-widest uppercase opacity-60">
                                  Sincronizado
                                </span>
                              </div>
                            </div>
                            {isAdmin && (
                              <button
                                onClick={() => handleDeletePost(post.id)}
                                className="text-[10px] font-black text-red-500/30 hover:text-red-500 uppercase tracking-widest transition-all p-3 hover:bg-red-500/5 rounded-xl"
                              >
                                BORRAR POST
                              </button>
                            )}
                          </header>

                          <p className="text-gray-200 text-2xl italic leading-[1.6] mb-12 whitespace-pre-wrap px-2">
                            {post.content}
                          </p>

                          {/* INTERACCIÓN RAYO ⚡ */}
                          <div className="flex items-center gap-8 border-t border-white/5 pt-10">
                            <button
                              onClick={() => handleLike(post.id)}
                              className="flex items-center gap-3 group/bolt bg-white/[0.03] hover:bg-blue-600/10 px-6 py-3 rounded-2xl border border-white/5 hover:border-blue-500/50 transition-all"
                            >
                              <span className="text-2xl group-hover/bolt:drop-shadow-[0_0_12px_rgba(59,130,246,1)] transition-all duration-300">
                                ⚡
                              </span>
                              <span className="font-black text-lg text-gray-500 group-hover/bolt:text-blue-400">
                                {likes[post.id] || 0}
                              </span>
                            </button>
                          </div>

                          {/* COMENTARIOS */}
                          <div className="mt-12">
                            <Comments postId={post.id} isAdmin={isAdmin} />
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </>
              )}

              {activeTab !== "feed" && (
                <div className="py-40 text-center border border-dashed border-white/5 rounded-[60px] bg-white/[0.01]">
                  <p className="text-gray-700 uppercase font-black tracking-[0.5em] text-[10px] italic">
                    Frecuencia en desarrollo
                  </p>
                </div>
              )}
            </div>

            {/* --- SIDEBAR --- */}
            <aside className="lg:col-span-4">
              <div className="sticky top-32 space-y-8">
                <div className="bg-white/[0.02] border border-white/5 p-10 rounded-[40px]">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 mb-8 italic">
                    MANIFIESTO
                  </h3>
                  <p className="text-gray-400 text-md leading-relaxed italic opacity-80">
                    {community.description}
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

// --- SUB-COMPONENTE: COMENTARIOS ---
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

  async function handleAddComment() {
    if (!newComment.trim() || !user) return;
    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Iniciado";
    const { error } = await supabase
      .from("comments")
      .insert({ post_id: postId, content: newComment, author: authorName });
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
    <div className="bg-white/[0.01] p-10 rounded-[50px] border border-white/5">
      <div className="space-y-8 mb-12">
        {comments.map((c) => (
          <div
            key={c.id}
            className="flex justify-between items-start group/comment border-b border-white/[0.02] pb-6"
          >
            <p className="text-md italic leading-relaxed">
              <span className="font-black text-blue-500 uppercase mr-4 tracking-tighter text-xs">
                {c.author}
              </span>
              <span className="text-gray-400">{c.content}</span>
            </p>
            {isAdmin && (
              <button
                onClick={() => handleDeleteComment(c.id)}
                className="opacity-0 group-hover/comment:opacity-100 text-[9px] font-black text-red-500 transition-all uppercase tracking-widest"
              >
                ELIMINAR
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-4">
        <input
          className="flex-1 bg-black border border-white/10 p-5 rounded-[20px] text-sm outline-none focus:border-blue-600 transition-all italic text-white"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Responder..."
        />
        <button
          onClick={handleAddComment}
          className="bg-white text-black px-10 rounded-[20px] text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all active:scale-95"
        >
          OK
        </button>
      </div>
    </div>
  );
}
