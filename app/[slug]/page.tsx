"use client";

export const dynamic = "force-dynamic";

import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";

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
  const [activeTab, setActiveTab] = useState("feed");
  const [userRole, setUserRole] = useState("INVITADO");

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

  // ESTA ES LA LÓGICA QUE SEPARA LOS RANGOS DE VERDAD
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
      setStats({ totalLikes: data.length, totalPosts: postsData.length });
    }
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
      await loadLikes(data);
    }
    setLoadingPosts(false);
  }, []);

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

        const esGratis = comm.slug.toLowerCase().trim() === "filosofia-actual";

        if (isAdmin || user?.id === comm.owner_id || esGratis) {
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
        } else {
          setHasAccess(false);
        }
      }
    }
    loadInitialData();
  }, [slug, user, isAdmin, loadPosts]);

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
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId, user_id: user.id });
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

  const isFilosofia = community?.slug?.toLowerCase() === "filosofia-actual";
  const isLocked =
    community.is_premium && !hasAccess && !isAdmin && !isFilosofia;

  return (
    <main className="min-h-screen bg-[#050505] text-white selection:bg-blue-500/30 font-sans">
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
                className="bg-blue-600 text-white px-8 py-2.5 rounded-full font-black uppercase text-[10px] tracking-widest shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all"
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

      <div className="max-w-3xl mx-auto pt-40 px-6 pb-40">
        <header className="text-center mb-16">
          <h1 className="text-6xl md:text-8xl font-black uppercase italic tracking-tighter leading-none mb-6">
            {community.title}
          </h1>
          <p className="text-gray-400 text-xl italic max-w-xl mx-auto leading-relaxed border-l-2 border-blue-600/30 px-6">
            {community.description}
          </p>
        </header>

        {/* PANEL DE AUTORIDAD: Se muestra si es el Admin Global O el dueño de este Umbral específico */}
        {(isAdmin || user?.id === community?.owner_id) && (
          <section className="mb-12 p-8 bg-white/[0.02] border border-white/10 rounded-[32px] shadow-2xl backdrop-blur-md">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
              <div className="space-y-1">
                <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 italic">
                  {isAdmin ? "Autoridad Global" : "Autoridad del Umbral"}
                </h3>

                {/* Estadísticas: El creador ahora puede ver el pulso de su comunidad */}
                <div className="flex gap-4 text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                  <span>{stats.totalPosts} PUBLICACIONES</span>
                  <span className="text-blue-400 font-black">
                    ⚡ {stats.totalLikes} ENERGÍA
                  </span>
                </div>
              </div>

              <div className="flex gap-3 w-full md:w-auto">
                {/* Acceso a la gestión de productos y precios de PayPal */}
                <Link
                  href="/creator/products"
                  className="flex-1 md:flex-none bg-white text-black px-8 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-600 hover:text-white transition-all text-center"
                >
                  💎 GESTIONAR PRECIOS
                </Link>

                {/* Capacidad de autodestrucción del umbral */}
                <button
                  onClick={handleDeleteCommunity}
                  className="flex-1 md:flex-none bg-red-600/10 text-red-500 border border-red-500/20 px-8 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-red-600 hover:text-white transition-all"
                >
                  ELIMINAR UMBRAL
                </button>
              </div>
            </div>
          </section>
        )}
        <nav className="flex items-center gap-2 mb-16 p-1.5 bg-white/[0.02] border border-white/5 rounded-2xl">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-xl font-black uppercase text-[10px] tracking-[0.2em] transition-all duration-500 ${activeTab === tab.id ? "bg-blue-600 text-white shadow-xl scale-[1.02]" : "text-gray-600 hover:text-white hover:bg-white/5"}`}
            >
              <span className="text-sm">{tab.icon}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </nav>

        {isLocked ? (
          <div className="py-24 bg-white/[0.02] border border-white/10 rounded-[60px] text-center px-10 backdrop-blur-3xl animate-in fade-in zoom-in duration-1000 relative overflow-hidden">
            <div className="absolute -top-24 -left-24 w-64 h-64 bg-blue-600/10 rounded-full blur-[100px]"></div>

            <span className="text-6xl mb-6 block drop-shadow-[0_0_15px_rgba(59,130,246,0.3)]">
              💎
            </span>
            <h2 className="text-4xl font-black uppercase italic mb-4 tracking-tighter">
              Contenido Bajo Umbral
            </h2>
            <p className="text-gray-500 text-xs mb-12 uppercase tracking-[0.3em] font-bold max-w-sm mx-auto leading-relaxed">
              Para visualizar los secretos y productos de este espacio, se
              requiere una llave de acceso activa.
            </p>

            <div className="grid gap-6 max-w-sm mx-auto relative z-10">
              <button
                onClick={() => {
                  if (!user) {
                    router.push(
                      `/register?redirect=${slug}&commId=${community.id}&price=${community.price || "29.00"}`,
                    );
                  } else {
                    router.push(
                      `/membership?price=${community.price || "29.00"}&commId=${community.id}`,
                    );
                  }
                }}
                className="group relative bg-white text-black py-6 rounded-2xl font-black uppercase text-xs tracking-[0.2em] hover:bg-blue-600 hover:text-white transition-all duration-500 shadow-2xl active:scale-95 overflow-hidden"
              >
                <span className="relative z-10">
                  ADQUIRIR ACCESO — ${community.price || "29.00"} USD
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-blue-800 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              </button>

              <p className="text-[8px] text-gray-700 uppercase font-black tracking-widest mt-4">
                Pago único • Acceso inmediato • Protocolo Umbral
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            {activeTab === "feed" && (
              <>
                {/* EDITOR: Permiso para Admin Global, Dueño de la Comunidad o Miembros con acceso */}
                {isAdmin ||
                user?.id === community?.owner_id ||
                (slug !== "filosofia-actual" && hasAccess) ? (
                  <div className="bg-[#0c0c0c] border border-white/10 p-8 rounded-[40px] shadow-2xl focus-within:border-blue-500/50 transition-all duration-500 mb-12">
                    <textarea
                      className="w-full bg-transparent text-white outline-none resize-none text-xl italic placeholder:text-gray-800"
                      placeholder="Escribe en el umbral..."
                      rows={3}
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                    />
                    <div className="flex justify-end mt-6">
                      <button
                        onClick={handleCreatePost}
                        disabled={posting || !newPost.trim()}
                        className="bg-blue-600 text-white px-10 py-3 rounded-full font-black uppercase text-[10px] tracking-widest hover:shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all active:scale-95 disabled:opacity-20"
                      >
                        {posting ? "..." : "PUBLICAR"}
                      </button>
                    </div>
                  </div>
                ) : (
                  slug === "filosofia-actual" && (
                    <div className="text-center py-6 border border-white/5 rounded-2xl opacity-30 uppercase text-[9px] font-black tracking-widest mb-12">
                      Solo la autoridad de Umbral puede transmitir aquí
                    </div>
                  )
                )}
                slug === "filosofia-actual" && (
                <div className="text-center py-6 border border-white/5 rounded-2xl opacity-30 uppercase text-[9px] font-black tracking-widest mb-12">
                  Solo la autoridad de Umbral puede transmitir aquí
                </div>
                )
                <div className="space-y-10">
                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-[#0c0c0c] border border-white/5 p-10 rounded-[48px] shadow-xl hover:border-white/10 transition-all"
                    >
                      <header className="flex justify-between items-center mb-8">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center font-black text-white">
                            {post.author?.[0]?.toUpperCase()}
                          </div>
                          <div>
                            <h4 className="font-black text-md uppercase italic tracking-tight">
                              {post.author}
                            </h4>
                            <span className="text-[8px] text-blue-500 font-bold uppercase tracking-widest opacity-60 italic">
                              Sincronizado
                            </span>
                          </div>
                        </div>
                        {isAdmin && (
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="text-[9px] font-black text-red-500/40 hover:text-red-500 uppercase tracking-widest transition-all p-2 rounded-lg hover:bg-red-500/5"
                          >
                            BORRAR
                          </button>
                        )}
                      </header>
                      <p className="text-gray-200 text-xl italic leading-relaxed mb-10 px-2 font-medium">
                        {post.content}
                      </p>
                      <div className="flex items-center gap-6 border-t border-white/5 pt-8">
                        <button
                          onClick={() => handleLike(post.id)}
                          className="flex items-center gap-3 group bg-white/[0.03] px-5 py-2.5 rounded-2xl border border-white/5 hover:border-blue-500/50 transition-all"
                        >
                          <span className="text-xl group-hover:scale-110 transition-transform">
                            ⚡
                          </span>
                          <span className="font-black text-lg text-gray-500 group-hover:text-blue-400">
                            {likes[post.id] || 0}
                          </span>
                        </button>
                      </div>
                      <div className="mt-10">
                        <Comments postId={post.id} isAdmin={isAdmin} />
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
            {activeTab !== "feed" && (
              <div className="py-40 text-center border border-dashed border-white/10 rounded-[60px] opacity-20 italic font-black uppercase tracking-widest text-xs">
                Canal encriptado
              </div>
            )}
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
    if (!confirm("¿Borrar?")) return;
    const { error } = await supabase
      .from("comments")
      .delete()
      .eq("id", commentId);
    if (!error) setComments((prev) => prev.filter((c) => c.id !== commentId));
  }

  return (
    <div className="bg-white/[0.02] p-8 rounded-[40px] border border-white/5 shadow-inner">
      <div className="space-y-6 mb-10">
        {comments.map((c) => (
          <div
            key={c.id}
            className="flex justify-between items-start group border-b border-white/[0.03] pb-4"
          >
            <p className="text-md italic leading-relaxed">
              <span className="font-black text-blue-500 uppercase mr-3 tracking-tighter text-[10px]">
                {c.author}
              </span>
              <span className="text-gray-400 font-medium">{c.content}</span>
            </p>
            {isAdmin && (
              <button
                onClick={() => handleDeleteComment(c.id)}
                className="opacity-0 group-hover:opacity-100 text-[8px] font-black text-red-500 transition-all uppercase p-2"
              >
                BORRAR
              </button>
            )}
          </div>
        ))}
        {comments.length === 0 && (
          <p className="text-[10px] font-black text-gray-800 uppercase tracking-widest italic">
            Sin ecos en el umbral
          </p>
        )}
      </div>
      <div className="flex gap-3">
        <input
          className="flex-1 bg-black border border-white/10 p-4 rounded-2xl text-sm outline-none focus:border-blue-600 transition-all italic text-white"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Responder..."
        />
        <button
          onClick={handleAddComment}
          className="bg-white text-black px-8 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all active:scale-95"
        >
          OK
        </button>
      </div>
    </div>
  );
}
