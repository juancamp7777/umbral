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
    if (!confirm("¿Eliminar esta comunidad?")) return;
    const res = await fetch("/api/community/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ communityId: community.id }),
    });
    if (res.ok) window.location.href = "/explore";
  }

  if (!community)
    return (
      <main className="p-10 text-white text-center">Cargando comunidad...</main>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="community-page text-white">
      <section className="p-10 border-b border-gray-800 flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold">{community.title}</h1>
          <p className="text-gray-400 mt-2">{community.description}</p>
        </div>
        {(isAdmin || user?.id === community.owner_id) && (
          <div className="flex gap-3">
            <Link href="/creator/products">
              <button className="bg-blue-600 px-4 py-2 rounded-lg font-bold">
                💰 Precio
              </button>
            </Link>
            <button
              onClick={handleDeleteCommunity}
              className="bg-red-600 px-4 py-2 rounded-lg"
            >
              🗑️ Borrar
            </button>
          </div>
        )}
      </section>

      {locked ? (
        <section className="p-20 text-center">
          <div className="bg-gray-900 p-10 rounded-2xl border border-gray-700 max-w-xl mx-auto">
            <h2 className="text-2xl font-bold mb-4">Contenido Premium</h2>
            <p className="text-gray-400 mb-6">
              Únete para ver las publicaciones.
            </p>
            {products.map((p) => (
              <button
                key={p.id}
                className="w-full bg-blue-500 py-3 rounded-xl font-bold"
              >
                Comprar por ${p.price}
              </button>
            ))}
          </div>
        </section>
      ) : (
        <div className="max-w-4xl mx-auto p-6">
          <CommunityTabs>
            {(tab) =>
              tab === "feed" && (
                <section>
                  <div className="mb-8 bg-gray-900 p-4 rounded-xl border border-gray-800">
                    <textarea
                      className="w-full bg-transparent border-none text-white focus:ring-0 resize-none"
                      placeholder="Comparte algo..."
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        onClick={handleCreatePost}
                        disabled={posting}
                        className="bg-blue-600 px-6 py-2 rounded-full font-bold"
                      >
                        {posting ? "Publicando..." : "Publicar"}
                      </button>
                    </div>
                  </div>

                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-white text-black p-6 rounded-2xl mb-6 shadow-lg"
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xl">
                          {post.author?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-bold text-lg">{post.author}</span>
                      </div>
                      <p className="text-gray-800 text-lg mb-4">
                        {post.content}
                      </p>
                      <Comments postId={post.id} />
                    </article>
                  ))}
                </section>
              )
            }
          </CommunityTabs>
        </div>
      )}
    </main>
  );
}

// --- COMPONENTE DE COMENTARIOS ---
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
    const { data, error } = await supabase
      .from("comments")
      .insert({
        post_id: postId,
        content: newComment,
        author: name,
        author_id: user.id,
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
    if (res.ok) setComments((prev) => prev.filter((c) => c.id !== commentId));
  }

  if (isLoading)
    return <p className="text-gray-500 text-xs">Verificando permisos...</p>;

  return (
    <div className="mt-4 bg-gray-50 p-4 rounded-xl">
      {comments.map((c) => (
        <div
          key={c.id}
          className="flex justify-between items-center mb-3 border-b border-gray-100 pb-2"
        >
          <div className="text-sm">
            <span className="font-bold text-blue-600">{c.author}: </span>
            <span className="text-gray-700">{c.content}</span>
          </div>
          {isAdmin && (
            <button
              onClick={() => handleDeleteComment(c.id)}
              className="bg-red-100 text-red-600 px-3 py-1 rounded-md text-[10px] font-bold hover:bg-red-200"
            >
              ELIMINAR
            </button>
          )}
        </div>
      ))}
      <div className="flex gap-2 mt-4">
        <input
          className="flex-1 bg-white border border-gray-300 p-2 rounded-lg text-sm text-black outline-none focus:border-blue-500"
          placeholder="Escribe un comentario..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          onClick={add}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
