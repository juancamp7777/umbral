"use client";

export const dynamic = "force-dynamic";

import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";

/**
 * COMPONENTE PRINCIPAL: PAGINA DE COMUNIDAD (UMBRAL)
 * Estructura: app/[slug]/page.tsx
 */
export default function CommunityPage() {
  const params = useParams();
  const router = useRouter();
  const slug =
    (Array.isArray(params?.slug) ? params.slug[0] : params?.slug) || "";

  const { user, isAdmin } = useAuth();
  const { t } = useLang();

  // Estados de la interfaz
  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [activeTab, setActiveTab] = useState("feed");

  // Estados de interacción
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [hasAccess, setHasAccess] = useState(false);
  const [products, setProducts] = useState<any[]>([]);

  // Configuración de pestañas con diseño de botones
  const tabs = [
    { id: "feed", label: "FEED", icon: "⚡" },
    { id: "eventos", label: "EVENTOS", icon: "🗓️" },
    { id: "recursos", label: "RECURSOS", icon: "📂" },
    { id: "miembros", label: "MIEMBROS", icon: "👥" },
  ];

  // --- CARGAR CONTEO DE RAYOS (LIKES) ---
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

  // --- CARGAR PUBLICACIONES (POR SLUG) ---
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

  // --- CARGAR DATOS INICIALES DEL UMBRAL ---
  useEffect(() => {
    async function loadInitialData() {
      if (!slug) return;

      const { data: comm, error } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .single();

      if (comm) {
        setCommunity(comm);
        loadPosts(slug);

        // Cargar productos/precios vinculados
        const { data: prods } = await supabase
          .from("community_products")
          .select("*")
          .eq("community_id", comm.id);
        setProducts(prods || []);

        // Verificar si el usuario tiene acceso (Compra activa)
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

  // --- CREAR NUEVA PUBLICACIÓN ---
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
      title: "Transmisión Umbral",
    });

    if (error) {
      alert("Error en la frecuencia: " + error.message);
    } else {
      setNewPost("");
      await loadPosts(slug);
    }
    setPosting(false);
  }

  // --- ELIMINAR PUBLICACIÓN (ADMIN) ---
  async function handleDeletePost(postId: string) {
    if (!confirm("¿Deseas purgar esta información?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }
  }

  // --- ENVIAR ENERGÍA (LIKE RAYO ⚡) ---
  async function handleLike(postId: string) {
    if (!user) return alert("Inicia sesión para enviar energía");

    // Enfoque: Insertar y reaccionar al resultado
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId, user_id: user.id });

    if (!error) {
      // Éxito: Aumentamos el contador localmente para que no parpadee
      setLikes((prev) => ({ ...prev, [postId]: (prev[postId] || 0) + 1 }));
    } else {
      // Si falla porque ya dio like, lo eliminamos (Efecto toggle)
      if (error.code === "23505") {
        const { error: delError } = await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);

        if (!delError) {
          setLikes((prev) => ({
            ...prev,
            [postId]: Math.max(0, (prev[postId] || 0) - 1),
          }));
        }
      }
    }
  }

  if (!community)
    return (
      <div className="flex h-screen items-center justify-center bg-[#050505]">
        <div className="text-blue-500 font-black tracking-[0.6em] animate-pulse text-sm">
          SINCRONIZANDO UMBRAL...
        </div>
      </div>
    );

  const isLocked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white pt-28 pb-24">
      <div className="max-w-6xl mx-auto px-6">
        {/* SECCIÓN SUPERIOR: IDENTIDAD */}
        <section className="relative mb-16 p-10 bg-white/[0.02] border border-white/5 rounded-[40px] overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 text-9xl font-black italic select-none pointer-events-none">
            ⚡
          </div>

          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
            <div className="max-w-2xl">
              <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-none mb-6">
                {community.title}
              </h1>
              <p className="text-gray-400 text-xl italic leading-relaxed border-l-2 border-blue-600 pl-6">
                {community.description}
              </p>
            </div>

            {(isAdmin || user?.id === community.owner_id) && (
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="/creator/products"
                  className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] transition-all shadow-xl shadow-blue-600/20 active:scale-95 text-center"
                >
                  💰 GESTIONAR PRECIO
                </Link>
                <button className="bg-red-900/10 text-red-500 border border-red-500/20 px-8 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-red-600 hover:text-white transition-all active:scale-95">
                  🗑️ ELIMINAR
                </button>
              </div>
            )}
          </div>
        </section>

        {/* BARRA DE NAVEGACIÓN (TABS) - DISEÑO DE BOTONES SEPARADOS */}
        <nav className="flex flex-wrap items-center gap-3 mb-16">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-8 py-4 rounded-2xl font-black uppercase text-[11px] tracking-[0.25em] transition-all duration-500 border ${
                activeTab === tab.id
                  ? "bg-blue-600 border-blue-500 text-white shadow-[0_0_25px_rgba(37,99,235,0.3)] scale-105"
                  : "bg-white/5 border-white/5 text-gray-500 hover:border-white/20 hover:text-white"
              }`}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </nav>

        {isLocked ? (
          <div className="max-w-2xl mx-auto text-center py-24 bg-white/[0.02] border border-white/10 rounded-[50px] backdrop-blur-xl">
            <h2 className="text-3xl font-black uppercase italic mb-8 tracking-tighter">
              Umbral Bloqueado
            </h2>
            <p className="text-gray-500 mb-12 italic">
              Este espacio requiere una llave de acceso activa.
            </p>
            <div className="grid gap-4 px-12">
              {products.map((p) => (
                <button
                  key={p.id}
                  className="w-full bg-white text-black py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 hover:text-white transition-all active:scale-95"
                >
                  ADQUIRIR {p.name} — ${p.price}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* FEED PRINCIPAL */}
            <div className="lg:col-span-8 space-y-12">
              {activeTab === "feed" && (
                <>
                  {/* EDITOR DE PUBLICACIONES */}
                  <div className="bg-[#0a0a0a] border border-white/10 p-10 rounded-[40px] focus-within:border-blue-500/50 transition-all shadow-2xl">
                    <textarea
                      className="w-full bg-transparent text-white outline-none resize-none text-2xl italic placeholder:text-gray-800"
                      placeholder="Transmite tu conocimiento..."
                      rows={3}
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                    />
                    <div className="flex justify-end mt-6">
                      <button
                        onClick={handleCreatePost}
                        disabled={posting || !newPost.trim()}
                        className="bg-blue-600 text-white px-12 py-4 rounded-full font-black uppercase text-[10px] tracking-[0.3em] disabled:opacity-10 hover:shadow-[0_0_30px_rgba(37,99,235,0.4)] transition-all active:scale-95"
                      >
                        {posting ? "ENVIANDO..." : "PUBLICAR"}
                      </button>
                    </div>
                  </div>

                  {/* LISTA DE POSTS */}
                  <div className="space-y-10">
                    {posts.length === 0 ? (
                      <div className="py-20 text-center text-gray-700 italic font-black uppercase tracking-widest text-xs">
                        El umbral está en silencio
                      </div>
                    ) : (
                      posts.map((post) => (
                        <article
                          key={post.id}
                          className="bg-[#0a0a0a] border border-white/5 p-10 rounded-[50px] hover:border-white/10 transition-all duration-700 group shadow-lg"
                        >
                          <header className="flex justify-between items-center mb-10">
                            <div className="flex items-center gap-5">
                              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center font-black text-xl text-white shadow-xl">
                                {post.author?.[0]?.toUpperCase()}
                              </div>
                              <div>
                                <h4 className="font-black text-lg uppercase italic tracking-tight">
                                  {post.author}
                                </h4>
                                <span className="text-[9px] text-blue-500 font-bold tracking-widest uppercase opacity-70">
                                  Sincronizado
                                </span>
                              </div>
                            </div>
                            {isAdmin && (
                              <button
                                onClick={() => handleDeletePost(post.id)}
                                className="text-[9px] font-black text-red-500/30 hover:text-red-500 uppercase tracking-widest transition-all p-2 hover:bg-red-500/5 rounded-xl border border-transparent hover:border-red-500/10"
                              >
                                ELIMINAR POST
                              </button>
                            )}
                          </header>

                          <p className="text-gray-200 text-2xl italic leading-relaxed mb-10 whitespace-pre-wrap">
                            {post.content}
                          </p>

                          {/* INTERACCIÓN RAYO ⚡ */}
                          <div className="flex items-center gap-6 border-t border-white/5 pt-10">
                            <button
                              onClick={() => handleLike(post.id)}
                              className="flex items-center gap-3 group/bolt bg-white/[0.03] hover:bg-blue-600/10 px-6 py-3 rounded-2xl border border-white/5 hover:border-blue-500/50 transition-all"
                            >
                              <span className="text-2xl group-hover/bolt:drop-shadow-[0_0_10px_rgba(59,130,246,1)] transition-all duration-300">
                                ⚡
                              </span>
                              <span className="font-black text-lg text-gray-500 group-hover/bolt:text-blue-400 transition-colors">
                                {likes[post.id] || 0}
                              </span>
                            </button>
                          </div>

                          {/* SECCIÓN COMENTARIOS */}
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
                <div className="py-32 text-center bg-white/[0.01] border border-dashed border-white/5 rounded-[50px]">
                  <p className="text-gray-600 uppercase font-black tracking-[0.4em] text-[10px] italic">
                    Frecuencia en desarrollo...
                  </p>
                </div>
              )}
            </div>

            {/* SIDEBAR DERECHO */}
            <aside className="lg:col-span-4">
              <div className="sticky top-32 space-y-6">
                <div className="bg-white/[0.02] border border-white/5 p-8 rounded-[32px]">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 mb-6 italic">
                    MANIFIESTO
                  </h3>
                  <p className="text-gray-400 text-sm leading-relaxed italic opacity-80">
                    {community.description}
                  </p>
                </div>

                <div className="bg-gradient-to-br from-blue-600/10 to-transparent border border-blue-500/10 p-8 rounded-[32px]">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-white mb-4 italic">
                    ESTADÍSTICAS
                  </h3>
                  <div className="flex justify-between items-center text-xs font-black uppercase tracking-widest italic text-gray-500">
                    <span>Miembros:</span>
                    <span className="text-blue-500">--</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

// --- COMPONENTE HIJO: COMENTARIOS ---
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

    const { error } = await supabase.from("comments").insert({
      post_id: postId,
      content: newComment,
      author: authorName,
    });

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
              <p className="text-md italic leading-relaxed">
                <span className="font-black text-blue-500 uppercase mr-3 tracking-tighter text-xs">
                  {c.author}
                </span>
                <span className="text-gray-400 font-medium">{c.content}</span>
              </p>
              {isAdmin && (
                <button
                  onClick={() => handleDeleteComment(c.id)}
                  className="opacity-0 group-hover/comment:opacity-100 text-[8px] font-black text-red-500 transition-opacity uppercase tracking-widest"
                >
                  ELIMINAR
                </button>
              )}
            </div>
          ))
        ) : (
          <p className="text-[10px] font-black text-gray-800 uppercase tracking-widest italic">
            Silencio en el umbral
          </p>
        )}
      </div>

      <div className="flex gap-3">
        <input
          className="flex-1 bg-black border border-white/10 p-5 rounded-2xl text-sm outline-none focus:border-blue-600 transition-all italic text-white"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Responder..."
        />
        <button
          onClick={handleAddComment}
          className="bg-white text-black px-8 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-blue-600 hover:text-white transition-all shadow-lg active:scale-95"
        >
          ENVIAR
        </button>
      </div>
    </div>
  );
}
