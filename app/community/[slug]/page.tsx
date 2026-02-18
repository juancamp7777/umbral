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

  // FUNCIÓN PARA ELIMINAR POSTS (Movida fuera del useEffect para que funcione)
  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar este post definitivamente?")) return;

    const { error } = await supabase.from("posts").delete().eq("id", postId);

    if (error) {
      // Si ves este alert, la política de Supabase sigue bloqueándote
      alert("Supabase no permitió el borrado: " + error.message);
      console.error("Error de RLS:", error);
    } else {
      // Solo si Supabase confirma éxito, actualizamos la interfaz
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      alert("Post eliminado con éxito de la base de datos.");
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

      if (!error && data) {
        setCommunity(data);
      }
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
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });

    if (error) console.error("Error cargando posts:", error.message);
    setPosts(data || []);
    if (data) loadLikes(data);
    setLoadingPosts(false);
  }

  async function loadLikes(postsData: any[]) {
    const ids = postsData.map((p) => p.id);
    const { data, error } = await supabase
      .from("post_likes")
      .select("post_id")
      .in("post_id", ids);

    if (error) console.error("Error cargando likes:", error.message);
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

    if (error) {
      alert("Error al publicar: " + error.message);
    } else {
      setNewPost("");
      loadPosts();
    }
    setPosting(false);
  }

  async function handleLike(postId: string) {
    if (!user) return alert("Debes iniciar sesión");
    const { error } = await supabase.from("post_likes").insert({
      post_id: postId,
    });

    if (error) {
      alert("Error al dar like: " + error.message);
    } else {
      loadPosts();
    }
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

  if (!community) return <main className="p-10 text-white">Cargando...</main>;

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="community-page text-black">
      <section
        className="community-hero"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "40px 20px",
          borderBottom: "1px solid #2d3748",
        }}
      >
        <div className="text-white">
          <h1 className="text-3xl font-bold">{community.title}</h1>
          <p className="text-gray-400">{community.description}</p>
          {community.is_premium && (
            <span className="community-badge mt-2 inline-block">Premium</span>
          )}
        </div>

        {(isAdmin || user?.id === community.owner_id) && (
          <div style={{ display: "flex", gap: "10px" }}>
            <Link href="/creator/products">
              <button
                style={{
                  background: "#3b82f6",
                  color: "white",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: "bold",
                }}
              >
                💰 Precio
              </button>
            </Link>
            <button
              onClick={handleDeleteCommunity}
              style={{
                background: "#ef4444",
                color: "white",
                padding: "8px 16px",
                borderRadius: "8px",
                border: "none",
                cursor: "pointer",
              }}
            >
              🗑️ Borrar
            </button>
          </div>
        )}
      </section>

      {locked ? (
        <section style={{ textAlign: "center", padding: "50px" }}>
          <div
            style={{
              background: "#1a202c",
              padding: "40px",
              borderRadius: "20px",
              border: "1px solid #2d3748",
              maxWidth: "600px",
              margin: "0 auto",
            }}
          >
            <h2 className="text-2xl font-bold text-white mb-4">
              {t.lockedTitle || "Contenido Privado"}
            </h2>
            <p className="text-gray-400 mb-8">
              Esta comunidad requiere membresía activa.
            </p>
            {products.length > 0 ? (
              <div style={{ display: "grid", gap: "15px" }}>
                {products.map((product) => (
                  <div
                    key={product.id}
                    style={{
                      background: "#2d3748",
                      padding: "20px",
                      borderRadius: "12px",
                      border: "1px solid #3b82f6",
                    }}
                  >
                    <h3 className="text-white font-bold">{product.name}</h3>
                    <button
                      className="w-full bg-blue-600 mt-4 py-2 rounded-lg text-white font-bold"
                      onClick={() => handlePurchase(product)}
                    >
                      Comprar por ${product.price}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-yellow-500">
                Aún no hay productos configurados.
              </p>
            )}
          </div>
        </section>
      ) : (
        <section className="community-layout">
          <aside className="community-sidebar p-4 text-white">
            <div className="sidebar-block">
              <h3 className="font-bold border-b border-gray-700 mb-2">
                Sobre nosotros
              </h3>
              <p>{community.description}</p>
            </div>
          </aside>

          <CommunityTabs>
            {(tab) => {
              if (tab === "feed") {
                return (
                  <section className="community-feed p-4">
                    <div
                      className="bg-gradient-to-br from-[#111827] to-[#0f172a]
border border-white/10 rounded-2xl p-6 mb-8
backdrop-blur-xl shadow-lg shadow-black/30"
                    >
                      <textarea
                        className="w-full bg-transparent text-white placeholder-gray-500
    outline-none resize-none text-lg"
                        placeholder="¿Qué estás construyendo hoy?"
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                      />

                      <div className="flex justify-end mt-4">
                        <button
                          onClick={handleCreatePost}
                          disabled={posting || !newPost.trim()}
                          className="px-6 py-2 rounded-full bg-blue-600 text-white font-medium
      hover:bg-blue-500 hover:scale-105 active:scale-95
      transition-all duration-200 shadow-lg shadow-blue-500/20
      disabled:opacity-40"
                        >
                          {posting ? "Publicando..." : "Publicar"}
                        </button>
                      </div>
                    </div>

                    {posts.map((post) => (
                      <article
                        key={post.id}
                        className="bg-gradient-to-br from-[#111827] to-[#0f172a]
  border border-white/10 rounded-2xl p-6 mb-6
  shadow-xl shadow-black/40 backdrop-blur-xl
  transition-all duration-300 hover:scale-[1.01]"
                      >
                        <header className="flex justify-between items-center mb-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700
      text-white flex items-center justify-center font-semibold shadow-md shadow-blue-500/30"
                            >
                              {post.author?.[0]?.toUpperCase()}
                            </div>

                            <span className="font-semibold text-white">
                              {post.author}
                            </span>
                          </div>

                          {isAdmin && (
                            <button
                              onClick={() => handleDeletePost(post.id)}
                              className="text-xs text-red-400 border border-red-400/30 px-3 py-1 rounded-full
        hover:bg-red-500/10 transition-all duration-200"
                            >
                              Eliminar
                            </button>
                          )}
                        </header>

                        <div className="text-gray-300 mb-6 whitespace-pre-wrap leading-relaxed">
                          {post.content}
                        </div>

                        <div className="flex items-center gap-3 border-t border-white/10 pt-4">
                          <button
                            onClick={() => handleLike(post.id)}
                            className="group flex items-center gap-2 text-gray-400 hover:text-red-400 transition-all duration-200"
                          >
                            <span className="text-xl group-hover:scale-125 group-hover:-rotate-6 transition-transform duration-200">
                              ❤️
                            </span>
                            <span className="text-sm font-medium">
                              {likes[post.id] || 0}
                            </span>
                          </button>
                        </div>

                        <Comments postId={post.id} isAdmin={isAdmin} />
                      </article>
                    ))}
                  </section>
                );
              }
              return <div className="p-10 text-white">Próximamente...</div>;
            }}
          </CommunityTabs>
        </section>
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
  }, [postId]);

  async function add() {
    if (!newComment.trim() || !user) return;

    const name =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";

    const { data, error } = await supabase
      .from("comments")
      .insert({
        post_id: postId,
        content: newComment,
        author: name,
      })
      .select()
      .single();

    if (!error && data) {
      setComments((prev) => [...prev, data]);
      setNewComment("");
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (!confirm("¿Borrar este comentario?")) return;

    const res = await fetch("/api/comments/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId }),
    });

    if (res.ok) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  }

  if (isLoading)
    return <div className="text-xs text-gray-400 mt-4">Verificando...</div>;

  return (
    <div
      className="mt-6 bg-[#0f172a]/60 border border-white/10
    rounded-xl p-4 backdrop-blur-lg"
    >
      {comments.map((c) => (
        <div
          key={c.id}
          className="flex justify-between items-start text-sm mb-3 pb-3
          border-b border-white/5 last:border-0"
        >
          <div className="text-gray-300">
            <span className="font-semibold text-white mr-1">{c.author}</span>
            {c.content}
          </div>

          {isAdmin && (
            <button
              onClick={() => handleDeleteComment(c.id)}
              className="text-xs text-red-400 border border-red-400/30
              px-3 py-1 rounded-full hover:bg-red-500/10
              transition-all duration-200"
            >
              Eliminar
            </button>
          )}
        </div>
      ))}

      <div className="flex gap-2 mt-4">
        <input
          className="flex-1 bg-[#111827] border border-white/10
          rounded-full px-4 py-2 text-sm text-white
          placeholder-gray-500 focus:ring-1
          focus:ring-blue-500 outline-none transition"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Escribe un comentario..."
        />

        <button
          onClick={add}
          className="px-4 py-2 rounded-full bg-blue-600 text-white text-sm font-medium
          hover:bg-blue-500 hover:scale-105 active:scale-95
          transition-all duration-200"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
//ultimate
