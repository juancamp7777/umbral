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
    return <div className="p-20 text-center text-white">Cargando...</div>;
  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#0f172a] text-slate-200">
      {/* HEADER */}
      <header className="border-b border-slate-800 bg-[#1e293b]/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              {community.title}
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              {community.description}
            </p>
          </div>
          {(isAdmin || user?.id === community.owner_id) && (
            <div className="flex gap-3">
              <Link href="/creator/products">
                <button className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg text-sm transition">
                  💰 Productos
                </button>
              </Link>
            </div>
          )}
        </div>
      </header>

      {locked ? (
        <section className="py-20 flex justify-center px-6">
          <div className="bg-[#1e293b] p-8 rounded-2xl border border-slate-700 text-center max-w-md shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">Comunidad Premium</h2>
            <p className="text-slate-400 mb-8">
              Debes adquirir una membresía para acceder a este contenido
              exclusivo.
            </p>
            <div className="space-y-4">
              {products.map((p) => (
                <button
                  key={p.id}
                  className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-xl font-bold transition"
                >
                  Comprar por ${p.price}
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div className="max-w-4xl mx-auto px-6 py-10">
          <CommunityTabs>
            {(tab) =>
              tab === "feed" && (
                <div className="space-y-8">
                  {/* EDITOR */}
                  <div className="bg-[#1e293b] p-6 rounded-2xl border border-slate-700 shadow-xl">
                    <textarea
                      className="w-full bg-transparent border-none text-white text-lg placeholder-slate-500 focus:ring-0 resize-none"
                      placeholder="¿Qué quieres compartir hoy?"
                      rows={3}
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                    />
                    <div className="flex justify-end pt-4 border-t border-slate-800 mt-2">
                      <button
                        onClick={handleCreatePost}
                        disabled={posting || !newPost.trim()}
                        className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-8 py-2 rounded-full font-bold transition shadow-lg shadow-blue-900/20"
                      >
                        {posting ? "Publicando..." : "Publicar"}
                      </button>
                    </div>
                  </div>

                  {/* POSTS */}
                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-[#1e293b] rounded-2xl border border-slate-700 overflow-hidden shadow-lg transition hover:border-slate-600"
                    >
                      <div className="p-6">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center font-bold">
                            {post.author?.[0]?.toUpperCase()}
                          </div>
                          <span className="font-semibold text-slate-100">
                            {post.author}
                          </span>
                        </div>
                        <p className="text-slate-300 leading-relaxed text-lg whitespace-pre-wrap">
                          {post.content}
                        </p>
                      </div>
                      <div className="bg-[#0f172a]/50 p-4 border-t border-slate-800">
                        <Comments postId={post.id} />
                      </div>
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
    if (!confirm("¿Borrar comentario?")) return;
    const res = await fetch("/api/comments/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId }),
    });
    if (res.ok) setComments((prev) => prev.filter((c) => c.id !== commentId));
  }

  if (isLoading)
    return <div className="animate-pulse h-4 w-20 bg-slate-700 rounded"></div>;

  return (
    <div className="space-y-4">
      {comments.map((c) => (
        <div
          key={c.id}
          className="group flex justify-between items-start bg-[#1e293b] p-3 rounded-xl border border-slate-800"
        >
          <div className="text-sm">
            <span className="font-bold text-blue-400">{c.author}</span>
            <p className="text-slate-300 mt-1">{c.content}</p>
          </div>
          {isAdmin && (
            <button
              onClick={() => handleDeleteComment(c.id)}
              className="opacity-0 group-hover:opacity-100 bg-red-500/10 text-red-500 px-3 py-1 rounded-lg text-[10px] font-bold border border-red-500/20 hover:bg-red-500 hover:text-white transition-all"
            >
              ELIMINAR
            </button>
          )}
        </div>
      ))}
      <div className="flex gap-2 mt-2">
        <input
          className="flex-1 bg-[#0f172a] border border-slate-700 p-2 rounded-xl text-sm text-white focus:outline-none focus:border-blue-500 transition"
          placeholder="Escribe un comentario..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          onClick={add}
          className="bg-blue-600/20 text-blue-400 hover:bg-blue-600 hover:text-white px-4 py-2 rounded-xl text-sm font-bold transition"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
