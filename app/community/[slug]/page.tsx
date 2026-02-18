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
  const [likes, setLikes] = useState<Record<string, number>>({}); // Recuperamos Likes
  const [products, setProducts] = useState<any[]>([]);
  const [hasAccess, setHasAccess] = useState(false);

  // CARGA DE COMUNIDAD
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

  // CARGA DE ACCESO Y POSTS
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
    checkAccess();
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
    if (data) {
      setPosts(data);
      loadLikes(data); // Recuperamos la carga de likes
    }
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

  if (!community)
    return (
      <main className="p-10 text-white font-sans text-center">
        Cargando Umbral...
      </main>
    );
  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="community-page text-white bg-[#0a0a0a] min-h-screen font-sans">
      <section className="community-hero p-8 border-b border-gray-800 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{community.title}</h1>
          <p className="text-gray-400 mt-1">{community.description}</p>
        </div>
        {(isAdmin || user?.id === community.owner_id) && (
          <Link href="/creator/products">
            <button className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-full font-bold transition">
              💰 Precio
            </button>
          </Link>
        )}
      </section>

      {locked ? (
        <section className="p-20 text-center bg-[#111] rounded-3xl m-8 border border-gray-800 shadow-2xl max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold mb-4">Membresía Requerida</h2>
          <p className="text-gray-400 mb-8">
            Esta comunidad es exclusiva. Elige un plan para entrar.
          </p>
        </section>
      ) : (
        <section className="max-w-4xl mx-auto p-6">
          <CommunityTabs>
            {(tab) =>
              tab === "feed" && (
                <div className="space-y-6">
                  {/* Editor original con microanimación */}
                  <div className="post-editor bg-[#111] p-6 rounded-2xl border border-gray-800 shadow-inner">
                    <textarea
                      className="w-full bg-transparent border-none text-white text-lg placeholder-gray-600 focus:ring-0 resize-none"
                      placeholder="¿Qué hay de nuevo?"
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                    />
                    <div className="flex justify-end mt-2">
                      <button
                        onClick={handleCreatePost}
                        disabled={posting}
                        className="button-primary bg-blue-600 px-8 py-2 rounded-full font-bold hover:scale-105 transition-transform"
                      >
                        {posting ? "..." : "Publicar"}
                      </button>
                    </div>
                  </div>

                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="post-card bg-white text-black p-6 rounded-2xl shadow-xl transition-all hover:shadow-2xl"
                    >
                      <header className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center text-white font-bold">
                          {post.author?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-bold text-lg">{post.author}</span>
                      </header>
                      <div className="content text-gray-800 text-lg mb-4">
                        {post.content}
                      </div>

                      {/* Sección de Likes con tu dinámica original */}
                      <div className="flex items-center gap-4 text-sm text-gray-500 mb-4 border-t border-gray-100 pt-4">
                        <button className="flex items-center gap-1 hover:text-red-500 transition-colors">
                          ❤️ {likes[post.id] || 0}
                        </button>
                      </div>

                      {/* Componente de Comentarios restaurado */}
                      <Comments postId={post.id} />
                    </article>
                  ))}
                </div>
              )
            }
          </CommunityTabs>
        </section>
      )}
    </main>
  );
}

// COMPONENTE COMENTARIOS RECONSTRUIDO CON ESTILO UMBRAL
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

  async function handleDelete(id: string) {
    if (!confirm("¿Borrar este comentario de Umbral?")) return;
    const res = await fetch("/api/comments/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId: id }),
    });
    if (res.ok) setComments((prev) => prev.filter((c) => c.id !== id));
  }

  // Si está cargando auth, mostramos un placeholder sutil
  if (isLoading)
    return (
      <div className="text-[10px] text-gray-300 animate-pulse">
        Cargando interacción...
      </div>
    );

  return (
    <div className="comments-section bg-gray-50 p-4 rounded-xl border border-gray-100 mt-2">
      {comments.map((c) => (
        <div
          key={c.id}
          className="comment-item flex justify-between items-center group mb-2 pb-2 border-b border-gray-100 last:border-0"
        >
          <div className="text-sm">
            <span className="font-bold text-black">{c.author}: </span>
            <span className="text-gray-600">{c.content}</span>
          </div>

          {/* BOTÓN ELIMINAR BLINDADO: Aparecerá siempre que isAdmin sea true */}
          {isAdmin && (
            <button
              onClick={() => handleDelete(c.id)}
              className="delete-btn text-[9px] font-bold text-red-500 bg-red-50 px-2 py-1 rounded border border-red-100 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              ELIMINAR
            </button>
          )}
        </div>
      ))}

      {/* Input de comentarios con estilo original */}
      <div className="flex gap-2 mt-4">
        <input
          className="flex-1 bg-white border border-gray-200 p-2 rounded-lg text-sm text-black outline-none focus:ring-1 focus:ring-blue-400 transition-all"
          placeholder="Escribe un comentario..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          onClick={add}
          className="bg-black text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-gray-800 transition-all"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
