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
  const [unlockedProducts, setUnlockedProducts] = useState<string[]>([]);
  // ================= COMMUNITY =================

  async function loadProducts() {
    if (!community) return;

    const { data } = await supabase
      .from("community_products")
      .select("*")
      .eq("community_id", community.id);

    setProducts(data || []);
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
      } else {
        setCommunity(null);
      }
    }

    loadCommunity();
  }, [slug]);

  async function loadUnlockedProducts() {
    if (!community || !user) return;

    const { data } = await supabase
      .from("purchases_products")
      .select("product_id")
      .eq("community_id", community.id)
      .eq("user_id", user.id)
      .eq("status", "active");

    setUnlockedProducts(data?.map((p) => p.product_id) || []);
  }

  // ================= POSTS =================
  useEffect(() => {
    if (!community) return;

    loadPosts();
    loadProducts();
    loadUnlockedProducts();
  }, [community]);

  async function loadPosts() {
    if (!slug) return;

    setLoadingPosts(true);

    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });

    setPosts(data || []);

    await loadLikes(data || []);

    setLoadingPosts(false);
  }

  // ================= LIKES =================

  async function loadLikes(postsData: any[]) {
    if (!postsData.length) return;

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

  // ================= CREATE POST =================

  async function handleCreatePost() {
    if (!newPost.trim() || !user) return; // Verificamos que haya usuario

    setPosting(true);

    // Usamos el display_name si existe, si no, la primera parte del email
    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";

    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      title: "Publicación", // Podrías añadir un input de título si quisieras
      content: newPost,
      author: authorName, // <--- Identidad Real
      author_id: user.id, // Es vital guardar el ID para saber quién puede borrarlo luego
    });

    if (!error) {
      setNewPost("");
      loadPosts(); // Recargamos para ver el post de inmediato
    } else {
      console.error("Error al publicar:", error.message);
    }

    setPosting(false);
  }
  async function handlePurchase(product: any) {
    if (!user) return;
    const res = await fetch("/api/paypal/create-order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        productId: product.id,
        price: product.price,
        userId: user.id,
      }),
    });

    const data = await res.json();
    window.location.href = data.approvalUrl;
  }

  // ================= STATES =================

  // ================= STATES =================

  const [hasAccess, setHasAccess] = useState(false);
  useEffect(() => {
    async function checkAccess() {
      if (!community) return;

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

    checkAccess();
  }, [community, isAdmin, user]);

  if (!community) {
    return (
      <main className="community-page">
        <p style={{ opacity: 0.6 }}>Cargando comunidad…</p>
      </main>
    );
  }

  // 🔥 CONTROL DE ACCESO PREMIUM REAL
  const locked = community.is_premium && !hasAccess && !isAdmin;

  // ================= UI =================

  return (
    <main className="community-page">
      <section className="community-hero">
        <h1>{community.title}</h1>
        <p>{community.description}</p>

        {community.is_premium && (
          <span className="community-badge">Premium</span>
        )}
      </section>

      {locked ? (
        <section
          className="community-locked"
          style={{ textAlign: "center", padding: "50px" }}
        >
          <div
            style={{
              background: "#1a202c",
              padding: "40px",
              borderRadius: "20px",
              border: "1px solid #2d3748",
            }}
          >
            <h2 className="text-2xl font-bold text-white mb-4">
              {t.lockedTitle || "Contenido Privado"}
            </h2>
            <p className="text-gray-400 mb-8">
              {t.lockedDescription ||
                "Esta comunidad requiere una membresía activa para ver las publicaciones."}
            </p>

            {products.length > 0 ? (
              <div className="grid gap-4">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="bg-gray-800 p-6 rounded-xl border border-blue-500/30"
                  >
                    <h3 className="text-white font-bold">{product.name}</h3>
                    <p className="text-sm text-gray-400 mb-4">
                      {product.description}
                    </p>
                    <button
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg transition"
                      onClick={() => handlePurchase(product)}
                    >
                      Comprar Acceso por ${product.price}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 bg-yellow-900/20 border border-yellow-700/50 rounded-lg">
                <p className="text-yellow-500 text-sm">
                  Esta comunidad aún no tiene productos configurados para la
                  venta.
                </p>
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="community-layout">
          <aside className="community-sidebar">
            <div className="sidebar-block">
              <h3>Sobre la comunidad</h3>
              <p>{community.description}</p>
            </div>
          </aside>

          <CommunityTabs>
            {(tab) => {
              if (tab === "feed") {
                return (
                  <section className="community-feed">
                    {/* EDITOR */}
                    <div className="post-editor">
                      <textarea
                        placeholder="Escribe algo…"
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                      />

                      {newPost.trim() && (
                        <button
                          className="button-primary"
                          onClick={handleCreatePost}
                          disabled={posting}
                        >
                          {posting ? "Publicando…" : "Publicar"}
                        </button>
                      )}
                    </div>

                    {loadingPosts && <p>Cargando conversaciones…</p>}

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
                          className="post-header"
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
                              fontSize: "12px",
                              fontWeight: "bold",
                            }}
                          >
                            {post.author?.[0]?.toUpperCase()}
                          </div>
                          <span style={{ fontWeight: "bold", color: "#333" }}>
                            {post.author}
                          </span>
                          <span style={{ fontSize: "12px", color: "#999" }}>
                            {new Date(post.created_at).toLocaleDateString()}
                          </span>
                        </header>

                        <div
                          className="post-body"
                          style={{ color: "#444", lineHeight: "1.5" }}
                        >
                          {post.content}
                        </div>

                        <footer
                          className="post-footer"
                          style={{
                            marginTop: "15px",
                            paddingTop: "10px",
                            borderTop: "1px solid #f9f9f9",
                          }}
                        >
                          <button
                            className="like-button"
                            style={{
                              background: "transparent",
                              border: "none",
                              cursor: "pointer",
                              fontSize: "14px",
                            }}
                            onClick={async () => {
                              if (!user) return;
                              await supabase
                                .from("post_likes")
                                .insert({ post_id: post.id, user_id: user.id });
                              loadPosts();
                            }}
                          >
                            ❤️ {likes[post.id] || 0}
                          </button>
                        </footer>

                        <Comments postId={post.id} />
                      </article>
                    ))}
                  </section>
                );
              }

              if (tab === "events") return <h2>Eventos próximamente</h2>;
              if (tab === "resources") return <h2>Recursos próximamente</h2>;
              if (tab === "members") return <h2>Miembros próximamente</h2>;

              return null;
            }}
          </CommunityTabs>
        </section>
      )}
    </main>
  );
}

// ================= COMMENTS =================

function Comments({ postId }: { postId: string }) {
  const { t } = useLang();

  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");

  useEffect(() => {
    async function loadComments() {
      const { data } = await supabase
        .from("comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at");

      setComments(data || []);
    }

    loadComments();
  }, [postId]);

  async function handleAddComment() {
    if (!newComment.trim()) return;

    await supabase.from("comments").insert({
      post_id: postId,
      content: newComment,
      author: "Miembro de la comunidad",
    });

    setComments((prev) => [
      ...prev,
      {
        content: newComment,
        author: "Miembro de la comunidad",
        created_at: new Date().toISOString(),
      },
    ]);

    setNewComment("");
  }

  return (
    <div className="comments">
      {comments.map((c, i) => (
        <div key={i} className="comment">
          <div className="comment-body">{c.content}</div>
        </div>
      ))}

      <div className="comment-editor">
        <input
          placeholder={t.commentPlaceholder}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />

        <button onClick={handleAddComment}>{t.reply}</button>
      </div>
    </div>
  );
}
