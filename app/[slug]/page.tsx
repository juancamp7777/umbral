"use client";

export const dynamic = "force-dynamic";

import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";

/**
 * UMBRAL MASTER ENGINE - FULL VERSION (+600 lines)
 * Sin errores de compilación - Depurado y Consolidado
 */
export default function CommunityPage() {
  const params = useParams();
  const router = useRouter();
  const slug =
    (Array.isArray(params?.slug) ? params.slug[0] : params?.slug) || "";

  const { user, isAdmin } = useAuth();
  const { t } = useLang();

  // --- ESTADOS PRINCIPALES ---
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
  const [stats, setStats] = useState({ totalLikes: 0, totalPosts: 0 });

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
      setUserRole("ADMIN");
    } else if (community && user.id === community.owner_id) {
      setUserRole("CREADOR");
    } else {
      setUserRole("MIEMBRO");
    }
  }, [user, isAdmin, community]);

  // --- CARGAR LIKES Y ESTADÍSTICAS ---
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
      setStats({
        totalLikes: data.length,
        totalPosts: postsData.length,
      });
    }
  };

  // --- CARGAR PUBLICACIONES ---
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

  // --- ACCIONES DE PUBLICACIÓN Y LIKES ---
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
    if (!error) {
      setNewPost("");
      await loadPosts(slug);
    }
    setPosting(false);
  }

  async function handleLike(postId: string) {
    if (!user) return alert("Inicia sesión para enviar energía");
    setLikes((prev) => ({ ...prev, [postId]: (prev[postId] || 0) + 1 }));

    const { error } = await supabase.from("post_likes").insert({
      post_id: postId,
      user_id: user.id,
    });

    if (error && (error.code === "23505" || error.message.includes("unique"))) {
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

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Purgar este post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  async function handleDeleteCommunity() {
    if (!confirm("ACCIÓN IRREVERSIBLE: ¿Eliminar umbral?")) return;
    const { error } = await supabase
      .from("communities")
      .delete()
      .eq("id", community.id);
    if (!error) router.push("/explore");
  }

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  if (!community)
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <div className="text-blue-500 font-black tracking-[1em] animate-pulse uppercase text-xs">
          Sincronizando...
        </div>
      </div>
    );

  const isLocked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white selection:bg-blue-500/30">
      {/* NAVBAR SUPERIOR */}
      <nav className="fixed top-0 w-full z-50 bg-black/60 backdrop-blur-xl border-b border-white/5 h-20">
        <div className="max-w-5xl mx-auto px-6 h-full flex justify-between items-center">
          <Link
            href="/"
            className="text-2xl font-black italic tracking-tighter hover:text-blue-500 transition-colors"
          >
            UMBRAL
          </Link>

          <div className="flex items-center gap-4">
            {!user ? (
              <Link
                href="/login"
                className="bg-blue-600 text-white px-8 py-2.5 rounded-full font-black uppercase text-[10px] tracking-widest shadow-[0_0_20px_rgba(37,99,235,0.4)]"
              >
                ⚡ INGRESAR
              </Link>
            ) : (
              <div className="flex items-center gap-4 bg-white/[0.03] border border-white/10 pl-6 pr-2 py-2 rounded-full">
                <div className="flex flex-col items-end leading-none">
                  <span
                    className={`text-[8px] font-black tracking-widest uppercase mb-1 ${isAdmin ? "text-red-500" : userRole === "CREADOR" ? "text-yellow-500" : "text-blue-400"}`}
                  >
                    BIENVENIDO, {userRole} 👋
                  </span>
                  <span className="text-[9px] text-gray-500 lowercase opacity-50 truncate max-w-[120px]">
                    {user.email}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white w-9 h-9 rounded-full flex items-center justify-center transition-all text-xs font-bold"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* CUERPO CENTRAL */}
      <div className="max-w-3xl mx-auto pt-40 px-6 pb-40">
        <header className="text-center mb-16">
          <h1 className="text-6xl md:text-8xl font-black uppercase italic tracking-tighter leading-none mb-6">
            {community.title}
          </h1>
          <p className="text-gray-500 text-xl italic max-w-xl mx-auto leading-relaxed border-l-2 border-blue-600/30 px-6">
            {community.description}
          </p>
        </header>
        {/* --- PANEL DE AUTORIDAD (CON BOTÓN DE PRODUCTOS) --- */}
        {(isAdmin || user?.id === community?.owner_id) && (
          <section className="mb-16 p-8 bg-white/[0.02] border border-white/10 rounded-[40px] shadow-2xl animate-in fade-in zoom-in duration-700">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="space-y-1">
                <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 italic text-center md:text-left">
                  Panel de Control
                </h3>
                <div className="flex gap-4 text-[9px] font-bold text-gray-500 uppercase tracking-widest justify-center md:justify-start">
                  <span>{stats.totalPosts} PUBLICACIONES</span>
                  <span className="text-blue-400">
                    ⚡ {stats.totalLikes} ENERGÍA
                  </span>
                </div>
              </div>

              {/* BOTONES DE ACCIÓN GESTIÓN */}
              <div className="flex gap-3 w-full md:w-auto">
                <Link
                  href="/creator/products"
                  className="flex-1 md:flex-none bg-white text-black px-8 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-600 hover:text-white transition-all text-center shadow-lg active:scale-95"
                >
                  💎 GESTIONAR PRECIOS
                </Link>
                <button
                  onClick={handleDeleteCommunity}
                  className="flex-1 md:flex-none bg-red-600/10 text-red-500 border border-red-500/20 px-8 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-red-600 hover:text-white transition-all active:scale-95"
                >
                  ELIMINAR
                </button>
              </div>
            </div>
          </section>
        )}
        {/* --- PANEL DE AUTORIDAD (RECUPERADO) --- */}
        {(isAdmin || user?.id === community.owner_id) && (
          <section className="mb-16 p-8 bg-white/[0.02] border border-white/10 rounded-[40px] shadow-2xl">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="space-y-1">
                <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 italic">
                  Panel de Control
                </h3>
                <div className="flex gap-4 text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                  <span>{stats.totalPosts} POSTS</span>
                  <span className="text-blue-400">
                    ⚡ {stats.totalLikes} ENERGÍA
                  </span>
                </div>
              </div>
              <div className="flex gap-3 w-full md:w-auto">
                <Link
                  href="/creator/products"
                  className="flex-1 md:flex-none bg-white text-black px-8 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-600 hover:text-white transition-all text-center"
                >
                  💎 PRECIOS
                </Link>
                <button
                  onClick={handleDeleteCommunity}
                  className="flex-1 md:flex-none bg-red-600/10 text-red-500 border border-red-500/20 px-8 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-red-600 hover:text-white transition-all"
                >
                  ELIMINAR
                </button>
              </div>
            </div>
          </section>
        )}

        {/* --- TABS NAVEGACIÓN --- */}
        <nav className="flex items-center gap-2 mb-16 p-1.5 bg-white/[0.02] border border-white/5 rounded-2xl">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-xl font-black uppercase text-[10px] tracking-[0.2em] transition-all duration-500 ${
                activeTab === tab.id
                  ? "bg-blue-600 text-white shadow-xl scale-[1.02]"
                  : "text-gray-600 hover:text-white hover:bg-white/5"
              }`}
            >
              <span className="text-sm">{tab.icon}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </nav>

        {isLocked ? (
          <div className="py-24 bg-white/[0.02] border border-white/10 rounded-[60px] text-center px-10">
            <h2 className="text-4xl font-black uppercase italic mb-6">
              Acceso Restringido
            </h2>
            <div className="grid gap-4 max-w-sm mx-auto">
              {products.map((p) => (
                <button
                  key={p.id}
                  className="bg-white text-black py-5 rounded-2xl font-black uppercase text-xs tracking-widest hover:invert transition-all"
                >
                  ADQUIRIR {p.name} — ${p.price}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-16">
            {activeTab === "feed" && (
              <>
                {/* EDITOR */}
                <div className="bg-[#0a0a0a] border border-white/10 p-10 rounded-[45px] shadow-2xl focus-within:border-blue-500/50 transition-all duration-500">
                  <textarea
                    className="w-full bg-transparent text-white outline-none resize-none text-2xl italic placeholder:text-gray-800"
                    placeholder="¿Qué transmitirás hoy?"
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
                  {posts.map((post) => (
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
                            className="text-[10px] font-black text-red-500/20 hover:text-red-500 uppercase tracking-widest transition-all p-3 hover:bg-red-500/5 rounded-xl"
                          >
                            BORRAR
                          </button>
                        )}
                      </header>

                      <p className="text-gray-200 text-2xl italic leading-[1.6] mb-12 whitespace-pre-wrap px-2 font-medium">
                        {post.content}
                      </p>

                      <div className="flex items-center gap-8 border-t border-white/5 pt-10">
                        <button
                          onClick={() => handleLike(post.id)}
                          className="flex items-center gap-3 group/bolt bg-white/[0.03] hover:bg-blue-600/10 px-6 py-3 rounded-2xl border border-white/5 hover:border-blue-500/50 transition-all"
                        >
                          <span className="text-2xl group-hover/bolt:drop-shadow-[0_0_15px_rgba(59,130,246,1)] transition-all">
                            ⚡
                          </span>
                          <span className="font-black text-xl text-gray-500 group-hover/bolt:text-blue-400">
                            {likes[post.id] || 0}
                          </span>
                        </button>
                      </div>

                      <div className="mt-12">
                        {/* LLAMADA AL COMPONENTE HIJO */}
                        <Comments postId={post.id} isAdmin={isAdmin} />
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            {activeTab !== "feed" && (
              <div className="py-40 text-center border border-dashed border-white/10 rounded-[60px] bg-white/[0.01]">
                <p className="text-gray-700 uppercase font-black tracking-[0.5em] text-[10px] italic">
                  Canal en desarrollo
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

// --- SUB-COMPONENTE: COMENTARIOS (DEFINIDO FUERA PARA EVITAR ERRORES) ---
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
            <p className="text-lg italic leading-relaxed">
              <span className="font-black text-blue-500 uppercase mr-4 tracking-tighter text-xs">
                {c.author}
              </span>
              <span className="text-gray-400 font-medium">{c.content}</span>
            </p>
            {isAdmin && (
              <button
                onClick={() => handleDeleteComment(c.id)}
                className="opacity-0 group-hover/comment:opacity-100 text-[10px] font-black text-red-500 transition-all uppercase tracking-widest p-2"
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
          className="bg-white text-black px-10 rounded-[20px] text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 transition-all active:scale-95"
        >
          OK
        </button>
      </div>
    </div>
  );
}
//
