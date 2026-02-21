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

  // --- ESTADOS ---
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

  const tabs = [
    { id: "feed", label: "FEED", icon: "⚡" },
    { id: "eventos", label: "EVENTOS", icon: "🗓️" },
    { id: "recursos", label: "RECURSOS", icon: "📂" },
    { id: "miembros", label: "MIEMBROS", icon: "👥" },
  ];

  // --- IDENTIFICACIÓN DE ROL ---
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

  // --- CARGAR LIKES ---
  const loadLikes = async (postsData: any[]) => {
    const ids = postsData.map((p) => p.id);
    if (ids.length === 0) return;
    const { data } = await supabase
      .from("post_likes")
      .select("post_id")
      .in("post_id", ids);
    if (data) {
      const count: Record<string, number> = {};
      data.forEach((l) => {
        count[l.post_id] = (count[l.post_id] || 0) + 1;
      });
      setLikes(count);
    }
  };

  // --- CARGAR POSTS ---
  const loadPosts = useCallback(async (communitySlug: string) => {
    setLoadingPosts(true);
    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", communitySlug)
      .order("created_at", { ascending: false });

    if (data) {
      setPosts(data);
      await loadLikes(data);
    }
    setLoadingPosts(false);
  }, []);

  // --- CARGAR COMUNIDAD ---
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

  // --- ACCIONES ---
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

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
    if (error) {
      if (error.code === "23505") {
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

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Purgar este post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  if (!community)
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <div className="text-blue-500 font-black tracking-[1em] animate-pulse text-[10px]">
          SINCRONIZANDO UMBRAL...
        </div>
      </div>
    );

  const isLocked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white selection:bg-blue-500/30">
      {/* NAVBAR */}
      <nav className="fixed top-0 w-full z-50 bg-black/60 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-5xl mx-auto px-6 h-20 flex justify-between items-center">
          <Link
            href="/"
            className="text-2xl font-black italic tracking-tighter"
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
              <div className="flex items-center gap-4">
                {(isAdmin || user?.id === community?.owner_id) && (
                  <Link
                    href="/creator/products"
                    className="hidden md:block bg-white/5 hover:bg-white/10 text-white border border-white/10 px-5 py-2 rounded-xl font-black uppercase text-[9px] tracking-widest transition-all"
                  >
                    💎 PRODUCTOS
                  </Link>
                )}
                <div className="flex items-center gap-3 bg-white/[0.03] border border-white/10 pl-4 pr-1 py-1 rounded-full">
                  <div className="flex flex-col items-end leading-none">
                    <span
                      className={`text-[8px] font-black tracking-widest uppercase ${isAdmin ? "text-red-500" : userRole === "CREADOR" ? "text-yellow-500" : "text-blue-400"}`}
                    >
                      {userRole}
                    </span>
                    <span className="text-[9px] text-gray-500 lowercase truncate max-w-[100px] mt-1">
                      {user.email}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="bg-red-500/20 hover:bg-red-500 w-8 h-8 rounded-full flex items-center justify-center transition-all text-[10px] text-red-500 hover:text-white font-bold"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* CUERPO CENTRAL */}
      <div className="max-w-2xl mx-auto pt-40 px-6 pb-40">
        <header className="text-center mb-20">
          <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-[0.85] mb-6">
            {community.title}
          </h1>
          <p className="text-gray-500 text-xl italic max-w-lg mx-auto leading-relaxed">
            {community.description}
          </p>
        </header>

        {/* TABS CENTRADAS */}
        <nav className="flex items-center gap-2 mb-16 p-1 bg-white/[0.02] border border-white/5 rounded-2xl">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-black uppercase text-[9px] tracking-[0.2em] transition-all ${activeTab === tab.id ? "bg-blue-600 text-white shadow-xl" : "text-gray-600 hover:text-white"}`}
            >
              <span>{tab.icon}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </nav>

        {isLocked ? (
          <div className="py-20 bg-white/[0.02] border border-white/10 rounded-[50px] text-center px-10">
            <h2 className="text-3xl font-black uppercase italic mb-6 tracking-tighter">
              Acceso Restringido
            </h2>
            <div className="grid gap-4 max-w-sm mx-auto">
              {products.map((p) => (
                <button
                  key={p.id}
                  className="bg-white text-black py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:invert transition-all"
                >
                  ADQUIRIR {p.name} — ${p.price}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            {activeTab === "feed" && (
              <>
                <div className="bg-[#0a0a0a] border border-white/10 p-8 rounded-[40px] focus-within:border-blue-500/50 transition-all">
                  <textarea
                    className="w-full bg-transparent text-white outline-none resize-none text-xl italic placeholder:text-gray-800"
                    placeholder="¿Qué estás pensando?"
                    rows={2}
                    value={newPost}
                    onChange={(e) => setNewPost(e.target.value)}
                  />
                  <div className="flex justify-end mt-4">
                    <button
                      onClick={handleCreatePost}
                      disabled={posting || !newPost.trim()}
                      className="bg-blue-600 text-white px-10 py-3 rounded-full font-black uppercase text-[10px] tracking-widest disabled:opacity-20 transition-all"
                    >
                      {posting ? "..." : "PUBLICAR"}
                    </button>
                  </div>
                </div>

                <div className="space-y-8">
                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-[#0a0a0a] border border-white/5 p-10 rounded-[50px] hover:border-white/10 transition-all"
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
                            <span className="text-[8px] text-blue-500 font-bold uppercase tracking-widest opacity-60">
                              UMBRAL ELITE
                            </span>
                          </div>
                        </div>
                        {isAdmin && (
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="text-[9px] font-black text-red-500/30 hover:text-red-500 uppercase"
                          >
                            BORRAR
                          </button>
                        )}
                      </header>
                      <p className="text-gray-200 text-xl italic leading-relaxed mb-8 px-2">
                        {post.content}
                      </p>
                      <div className="flex items-center gap-6 border-t border-white/5 pt-8">
                        <button
                          onClick={() => handleLike(post.id)}
                          className="flex items-center gap-2 group bg-white/[0.03] px-5 py-2 rounded-2xl border border-white/5 hover:border-blue-500/50 transition-all"
                        >
                          <span className="text-xl group-hover:drop-shadow-[0_0_10px_rgba(59,130,246,1)] transition-all">
                            ⚡
                          </span>
                          <span className="font-black text-md text-gray-500 group-hover:text-blue-400">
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
    <div className="bg-white/[0.01] p-8 rounded-[40px] border border-white/5">
      <div className="space-y-6 mb-10">
        {comments.map((c) => (
          <div
            key={c.id}
            className="flex justify-between items-start border-b border-white/[0.02] pb-4"
          >
            <p className="text-md italic">
              <span className="font-black text-blue-500 uppercase mr-3 text-xs">
                {c.author}:
              </span>
              <span className="text-gray-400">{c.content}</span>
            </p>
            {isAdmin && (
              <button
                onClick={() => handleDeleteComment(c.id)}
                className="text-[8px] font-black text-red-500/20 hover:text-red-500 uppercase"
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <input
          className="flex-1 bg-black border border-white/10 p-4 rounded-2xl text-sm outline-none italic text-white"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Responder..."
        />
        <button
          onClick={handleAddComment}
          className="bg-white text-black px-6 rounded-xl text-[10px] font-black uppercase tracking-widest hover:invert transition-all"
        >
          OK
        </button>
      </div>
    </div>
  );
}
