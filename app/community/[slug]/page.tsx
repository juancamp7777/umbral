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
    const authorName =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";
    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      title: "Post",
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
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-white font-medium">
        Cargando Umbral...
      </div>
    );
  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      {/* HEADER PREMIUM */}
      <header className="px-8 py-10 max-w-6xl mx-auto flex justify-between items-end border-b border-white/5">
        <div>
          <span className="text-blue-500 font-bold tracking-widest text-xs uppercase mb-2 block">
            Comunidad Oficial
          </span>
          <h1 className="text-5xl font-black tracking-tighter italic">
            {community.title}
          </h1>
          <p className="text-gray-500 mt-4 text-lg max-w-xl leading-relaxed">
            {community.description}
          </p>
        </div>
        {(isAdmin || user?.id === community.owner_id) && (
          <Link href="/creator/products">
            <button className="bg-white text-black hover:bg-gray-200 px-8 py-3 rounded-full font-black text-sm transition-all hover:scale-105 active:scale-95 shadow-xl">
              GESTIONAR PRECIO
            </button>
          </Link>
        )}
      </header>

      {locked ? (
        <section className="py-20 px-6 flex justify-center">
          <div className="bg-[#111] p-12 rounded-[40px] border border-white/5 text-center max-w-xl shadow-2xl">
            <div className="text-5xl mb-6">🔒</div>
            <h2 className="text-3xl font-black mb-4">Contenido Exclusivo</h2>
            <p className="text-gray-400 mb-10 leading-relaxed">
              Únete a la membresía para desbloquear el feed y participar en la
              conversación.
            </p>
            <button className="w-full bg-blue-600 py-4 rounded-2xl font-bold text-xl hover:bg-blue-500 transition-all">
              Ver Planes de Acceso
            </button>
          </div>
        </section>
      ) : (
        <div className="max-w-3xl mx-auto py-12 px-6">
          <CommunityTabs>
            {(tab) =>
              tab === "feed" && (
                <div className="space-y-10">
                  {/* EDITOR CON ESTILO ORIGINAL */}
                  <div className="bg-[#111] p-1 rounded-[30px] border border-white/10 overflow-hidden focus-within:border-blue-500/50 transition-all shadow-2xl">
                    <textarea
                      className="w-full bg-transparent border-none text-white text-xl p-6 placeholder-gray-700 focus:ring-0 resize-none min-h-[120px]"
                      placeholder="Escribe algo a la comunidad..."
                      value={newPost}
                      onChange={(e) => setNewPost(e.target.value)}
                    />
                    <div className="flex justify-end p-4 bg-white/5 border-t border-white/5">
                      <button
                        onClick={handleCreatePost}
                        disabled={posting || !newPost.trim()}
                        className="bg-blue-600 hover:bg-blue-500 disabled:opacity-30 text-white px-10 py-3 rounded-full font-bold transition-all hover:scale-105"
                      >
                        {posting ? "Enviando..." : "Publicar"}
                      </button>
                    </div>
                  </div>

                  {/* POST CARDS ORIGINALES */}
                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-white rounded-[35px] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.2)] transition-all hover:-translate-y-1"
                    >
                      <div className="p-8">
                        <header className="flex items-center gap-4 mb-6">
                          <div className="w-12 h-12 bg-black rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg rotate-3">
                            {post.author?.[0]?.toUpperCase()}
                          </div>
                          <div>
                            <span className="block font-black text-black text-xl leading-none">
                              {post.author}
                            </span>
                            <span className="text-gray-400 text-xs font-bold uppercase tracking-wider">
                              Miembro Verificado
                            </span>
                          </div>
                        </header>
                        <div className="text-gray-900 text-xl leading-relaxed font-medium mb-8 whitespace-pre-wrap">
                          {post.content}
                        </div>

                        <div className="flex items-center gap-6 text-gray-400 border-t border-gray-100 pt-6">
                          <button className="flex items-center gap-2 hover:text-red-500 transition-all font-bold group">
                            <span className="text-2xl group-hover:scale-125 transition-transform inline-block">
                              ❤️
                            </span>
                            <span className="text-black">
                              {likes[post.id] || 0}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* SECCIÓN DE COMENTARIOS RECUPERADA */}
                      <div className="bg-gray-50/80 backdrop-blur-sm p-8 border-t border-gray-100">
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

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este aporte de la comunidad?")) return;
    const res = await fetch("/api/comments/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId: id }),
    });
    if (res.ok) setComments((prev) => prev.filter((c) => c.id !== id));
  }

  if (isLoading)
    return (
      <div className="h-4 w-32 bg-gray-200 animate-pulse rounded-full"></div>
    );

  return (
    <div className="space-y-4">
      {comments.map((c) => (
        <div
          key={c.id}
          className="flex justify-between items-center group bg-white p-4 rounded-2xl border border-gray-200/50 shadow-sm transition-all hover:shadow-md"
        >
          <p className="text-sm text-gray-800">
            <span className="font-black text-black uppercase text-[10px] tracking-widest mr-2">
              {c.author}
            </span>
            {c.content}
          </p>
          {isAdmin && (
            <button
              onClick={() => handleDelete(c.id)}
              className="opacity-0 group-hover:opacity-100 bg-red-50 text-red-500 px-4 py-1.5 rounded-full text-[9px] font-black tracking-tighter border border-red-100 hover:bg-red-500 hover:text-white transition-all"
            >
              ELIMINAR
            </button>
          )}
        </div>
      ))}

      <div className="flex gap-3 mt-6">
        <input
          className="flex-1 bg-white border-2 border-gray-100 p-4 rounded-2xl text-sm text-black outline-none focus:border-blue-500 transition-all font-medium"
          placeholder="Añade tu comentario..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          onClick={add}
          className="bg-black text-white px-8 py-4 rounded-2xl text-xs font-black hover:bg-gray-800 transition-all active:scale-95 shadow-lg"
        >
          ENVIAR
        </button>
      </div>
    </div>
  );
}
