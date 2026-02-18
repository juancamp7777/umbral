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
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const { t } = useLang();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});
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
      const ids = data.map((p) => p.id);
      const { data: likesData } = await supabase
        .from("post_likes")
        .select("post_id")
        .in("post_id", ids);
      const count: Record<string, number> = {};
      likesData?.forEach((l) => {
        count[l.post_id] = (count[l.post_id] || 0) + 1;
      });
      setLikes(count);
    }
    setLoadingPosts(false);
  }

  async function handleCreatePost() {
    if (!newPost.trim() || !user) return;
    setPosting(true);
    const name =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";
    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      title: "Post",
      content: newPost,
      author: name,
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
      <div className="min-h-screen bg-black flex items-center justify-center text-white">
        Cargando Umbral...
      </div>
    );
  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-black text-white">
      <header className="p-10 max-w-6xl mx-auto flex justify-between items-center border-b border-white/10">
        <div>
          <h1 className="text-4xl font-black italic uppercase tracking-tighter">
            {community.title}
          </h1>
          <p className="text-gray-500 mt-2">{community.description}</p>
        </div>
        {(isAdmin || user?.id === community.owner_id) && (
          <Link href="/creator/products">
            <button className="bg-white text-black px-6 py-2 rounded-full font-bold hover:scale-105 transition">
              GESTIONAR PRECIO
            </button>
          </Link>
        )}
      </header>

      {locked ? (
        <div className="p-20 text-center">
          <h2 className="text-2xl font-bold">Contenido Premium 🔒</h2>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto py-10 px-6">
          <CommunityTabs>
            {(tab) =>
              tab === "feed" && (
                <div className="space-y-8">
                  <div className="bg-[#111] p-6 rounded-[30px] border border-white/10 shadow-2xl">
                    <textarea
                      className="w-full bg-transparent border-none text-white text-lg placeholder-gray-700 focus:ring-0 resize-none"
                      placeholder="Escribe algo..."
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                    />
                    <div className="flex justify-end mt-4">
                      <button
                        onClick={handleCreatePost}
                        disabled={posting}
                        className="bg-blue-600 px-8 py-2 rounded-full font-bold transition hover:scale-105"
                      >
                        {posting ? "..." : "Publicar"}
                      </button>
                    </div>
                  </div>

                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-white rounded-[30px] p-8 shadow-xl transition-all"
                    >
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center text-white font-bold">
                          {post.author?.[0]?.toUpperCase()}
                        </div>
                        <span className="font-black text-black text-lg">
                          {post.author}
                        </span>
                      </div>
                      <p className="text-gray-800 text-xl font-medium mb-6">
                        {post.content}
                      </p>
                      <div className="flex items-center gap-4 text-gray-400 mb-6 border-t border-gray-100 pt-4">
                        <button className="flex items-center gap-1 hover:text-red-500 transition-colors font-bold">
                          ❤️{" "}
                          <span className="text-black">
                            {likes[post.id] || 0}
                          </span>
                        </button>
                      </div>
                      <Comments postId={post.id} />
                    </article>
                  ))}
                </div>
              )
            }
          </CommunityTabs>
        </div>
      )}
    </main>
  );
}

function Comments({ postId }: { postId: string }) {
  const { user, isAdmin, isLoading: authLoading } = useAuth();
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
    if (!confirm("¿Borrar comentario?")) return;
    const res = await fetch("/api/comments/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId: id }),
    });
    if (res.ok) setComments((prev) => prev.filter((c) => c.id !== id));
  }

  return (
    <div className="mt-4 space-y-3">
      {comments.map((c) => (
        <div
          key={c.id}
          className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100 group"
        >
          <p className="text-sm text-gray-700">
            <span className="font-bold text-black">{c.author}:</span>{" "}
            {c.content}
          </p>
          {/* Si aún está cargando el Auth, no mostramos nada. Si ya cargó y es Admin, mostramos el botón */}
          {!authLoading && isAdmin && (
            <button
              onClick={() => handleDelete(c.id)}
              className="bg-red-50 text-red-500 px-3 py-1 rounded-md text-[10px] font-black border border-red-100 hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100"
            >
              ELIMINAR
            </button>
          )}
        </div>
      ))}
      <div className="flex gap-2 mt-4">
        <input
          className="flex-1 bg-white border border-gray-200 p-2 rounded-xl text-sm text-black outline-none focus:border-blue-500 transition-all"
          placeholder="Escribe un comentario..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          onClick={add}
          className="bg-black text-white px-4 py-2 rounded-xl text-xs font-bold"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
