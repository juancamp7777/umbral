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
    setLoadingPosts(false);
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
      author_id: user.id,
    });

    if (!error) {
      setNewPost("");
      loadPosts();
    }
    setPosting(false);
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
              Contenido Privado
            </h2>
            {products.map((p) => (
              <button
                key={p.id}
                onClick={() => handlePurchase(p)}
                className="w-full bg-blue-600 mt-4 py-2 rounded-lg text-white font-bold"
              >
                Comprar por ${p.price}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section className="community-layout">
          <CommunityTabs>
            {(tab) =>
              tab === "feed" && (
                <section className="community-feed">
                  <div className="post-editor">
                    <textarea
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                      placeholder="¿Qué estás pensando?"
                    />
                    <button
                      onClick={handleCreatePost}
                      disabled={posting}
                      className="button-primary"
                    >
                      Publicar
                    </button>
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
                        <span style={{ fontWeight: "bold", color: "#333" }}>
                          {post.author}
                        </span>
                      </header>
                      <div style={{ color: "#444" }}>{post.content}</div>
                      <Comments postId={post.id} />
                    </article>
                  ))}
                </section>
              )
            }
          </CommunityTabs>
        </section>
      )}
    </main>
  );
}

function Comments({ postId }: { postId: string }) {
  const { user, isAdmin, isLoading } = useAuth();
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
      .insert({
        post_id: postId,
        content: newComment,
        author: name,
        author_id: user.id,
      })
      .select()
      .single();
    if (data) {
      setComments([...comments, data]);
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

  if (isLoading) return <p className="text-xs">Cargando...</p>;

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
          }}
        >
          <div style={{ color: "#333" }}>
            <strong>{c.author}:</strong> {c.content}
          </div>
          {isAdmin && (
            <button
              onClick={() => handleDeleteComment(c.id)}
              style={{
                color: "red",
                fontSize: "10px",
                fontWeight: "bold",
                border: "1px solid red",
                padding: "2px 5px",
                borderRadius: "4px",
                cursor: "pointer",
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
          style={{ fontSize: "12px" }}
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Comentar..."
        />
        <button
          onClick={add}
          style={{
            background: "#3b82f6",
            color: "white",
            padding: "4px 8px",
            borderRadius: "4px",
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
