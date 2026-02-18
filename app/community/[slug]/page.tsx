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

  // ================= CARGA DE DATOS =================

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

  // ================= ACCIONES =================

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
      author_id: user.id,
    });

    if (!error) {
      setNewPost("");
      loadPosts();
    }
    setPosting(false);
  }
  async function handleLike(postId: string) {
    if (!user) return;

    const { data } = await supabase
      .from("post_likes")
      .select("*")
      .eq("post_id", postId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (data) return; // ya dio like

    await supabase.from("post_likes").insert({
      post_id: postId,
      user_id: user.id,
    });

    loadPosts();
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
    <main className="community-page">
      {/* SECCIÓN HERO */}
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
        <div>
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
          <aside className="community-sidebar">
            <div className="sidebar-block">
              <h3>Sobre nosotros</h3>
              <p>{community.description}</p>
            </div>
          </aside>

          <CommunityTabs>
            {(tab) => {
              if (tab === "feed") {
                return (
                  <section className="community-feed">
                    <div className="post-editor">
                      <textarea
                        placeholder="¿Qué estás pensando?"
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                      />
                      {newPost.trim() && (
                        <button
                          className="button-primary"
                          onClick={handleCreatePost}
                          disabled={posting}
                        >
                          {posting ? "..." : "Publicar"}
                        </button>
                      )}
                    </div>
                    {posts.map((post) => (
                      <article
                        key={post.id}
                        className="post-card"
                        style={{
                          background: "white",
                          padding: "20px",
                          borderRadius: "12px",
                          marginBottom: "15px",
                          border: "1px solid #eee",
                        }}
                      >
                        <header
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            marginBottom: "10px",
                          }}
                        >
                          <div
                            style={{
                              width: "32px",
                              height: "32px",
                              borderRadius: "50%",
                              background: "#3b82f6",
                              color: "white",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: "bold",
                            }}
                          >
                            {post.author?.[0]?.toUpperCase()}
                          </div>
                          <span style={{ fontWeight: "bold", color: "#333" }}>
                            {post.author}
                          </span>
                        </header>
                        <div style={{ color: "#444", marginBottom: "10px" }}>
                          {post.content}
                        </div>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            marginBottom: "10px",
                          }}
                        >
                          <button
                            onClick={() => handleLike(post.id)}
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              fontSize: "18px",
                              transition: "transform 0.15s ease",
                            }}
                            onMouseDown={(e) => {
                              e.currentTarget.style.transform = "scale(1.3)";
                            }}
                            onMouseUp={(e) => {
                              e.currentTarget.style.transform = "scale(1)";
                            }}
                          >
                            ❤️
                          </button>

                          <span style={{ fontSize: "14px", color: "#555" }}>
                            {likes[post.id] || 0}
                          </span>
                        </div>

                        <Comments postId={post.id} />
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

// ================= COMPONENTE DE COMENTARIOS =================

// ================= COMPONENTE DE COMENTARIOS CORREGIDO =================

function Comments({ postId }: { postId: string }) {
  const { user, isAdmin, isLoading } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");

  // 1. Cargar comentarios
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
  }, [postId, isLoading]); // <--- Agregamos isLoading aquí para que re-renderice al reconocer al admin

  // 2. Función para añadir comentario (Faltaba en tu error)
  async function add() {
    if (!newComment.trim() || !user) return;
    const name =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";

    const { data } = await supabase
      .from("comments")
      .insert({
        post_id: postId,
        content: newComment,
        author: name,
        author_id: user.id,
      })
      .select()
      .single();

    if (data) {
      setComments((prev) => [...prev, data]);
      setNewComment("");
    }
  }

  // 3. Función para borrar comentario
  async function handleDeleteComment(commentId: string) {
    if (!confirm("¿Borrar este comentario?")) return;
    try {
      const res = await fetch("/api/comments/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId }),
      });
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
      }
    } catch (err) {
      console.error("Error al borrar");
    }
  }

  if (isLoading)
    return <div className="text-xs text-gray-400">Verificando permisos...</div>;

  return (
    <div
      style={{
        marginTop: "15px",
        background: "#f8f9fa",
        padding: "10px",
        borderRadius: "8px",
      }}
    >
      {comments.map((c) => (
        <div
          key={c.id}
          style={{
            fontSize: "13px",
            marginBottom: "8px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ color: "#333" }}>
            <strong style={{ color: "#000" }}>{c.author}:</strong> {c.content}
          </div>

          {isAdmin && (
            <button
              onClick={() => handleDeleteComment(c.id)}
              style={{
                background: "#fee2e2",
                border: "1px solid #ef4444",
                color: "#ef4444",
                cursor: "pointer",
                fontSize: "10px",
                padding: "2px 8px",
                borderRadius: "4px",
                fontWeight: "bold",
              }}
            >
              ELIMINAR
            </button>
          )}
        </div>
      ))}

      <div style={{ display: "flex", gap: "5px", marginTop: "10px" }}>
        <input
          className="flex-1 p-1 border rounded text-black"
          style={{ fontSize: "12px", color: "black" }}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Escribe un comentario..."
        />
        <button
          onClick={add}
          style={{
            background: "#3b82f6",
            color: "white",
            border: "none",
            borderRadius: "4px",
            padding: "4px 8px",
            fontSize: "12px",
            cursor: "pointer",
          }}
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
