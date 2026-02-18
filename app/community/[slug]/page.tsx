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
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<any[]>([]);
  const [hasAccess, setHasAccess] = useState(false);

  // --- LÓGICA DE DATOS (Mantenemos tu lógica funcional) ---
  useEffect(() => {
    async function loadCommunity() {
      if (!slug) return;
      const { data } = await supabase
        .from("communities")
        .select("*")
        .eq("slug", slug)
        .single();
      if (data) setCommunity(data);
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
    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });
    setPosts(data || []);
    if (data) loadLikes(data);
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
    const { error } = await supabase.from("posts").insert({
      community_slug: slug,
      title: "Publicación",
      content: newPost,
      author:
        user.user_metadata?.display_name ||
        user.email?.split("@")[0] ||
        "Usuario",
    });
    if (!error) {
      setNewPost("");
      loadPosts();
    }
    setPosting(false);
  }

  async function handleLike(postId: string) {
    if (!user) return;
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId });
    if (!error) loadPosts();
  }

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar este post?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  if (!community)
    return (
      <div className="min-h-screen bg-[#0a0e17] text-white p-10">
        Cargando...
      </div>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#0a0e17] text-white font-sans">
      {/* HEADER DE COMUNIDAD */}
      <div className="max-w-4xl mx-auto pt-10 px-4">
        <h1 className="text-2xl font-bold mb-1">{community.title}</h1>
        <p className="text-gray-400 text-sm mb-6">{community.description}</p>

        <CommunityTabs>
          {(tab) => (
            <div className="mt-6">
              {tab === "feed" && !locked && (
                <div className="space-y-6">
                  {/* EDITOR (Estilo de tu imagen) */}
                  <div className="bg-[#121826] border border-gray-800 rounded-xl p-6 shadow-xl">
                    <p className="text-gray-400 text-xs mb-4">
                      Comparte algo valioso...
                    </p>
                    <div className="flex gap-4 items-center">
                      <input
                        className="flex-1 bg-white text-black rounded-lg px-4 py-3 outline-none text-sm"
                        placeholder="¿Comparte algo con la comunidad...?"
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                      />
                      <button
                        onClick={handleCreatePost}
                        disabled={posting}
                        className="bg-gradient-to-r from-blue-600 to-blue-400 text-white px-8 py-3 rounded-lg font-bold text-sm hover:opacity-90 transition-opacity"
                      >
                        {posting ? "..." : "Publicar"}
                      </button>
                    </div>
                  </div>

                  {/* LISTA DE POSTS */}
                  <div className="space-y-4">
                    {posts.map((post) => (
                      <div
                        key={post.id}
                        className="bg-[#121826] border border-gray-800 rounded-xl p-6 shadow-md"
                      >
                        <div className="flex justify-between items-start mb-6">
                          <div className="flex gap-3 items-center">
                            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center font-bold text-sm">
                              {post.author?.[0].toUpperCase()}
                            </div>
                            <div>
                              <h4 className="font-bold text-sm">
                                {post.author}
                              </h4>
                              <p className="text-gray-500 text-[11px]">
                                Miembro de la comunidad
                              </p>
                            </div>
                          </div>
                          {isAdmin && (
                            <button
                              onClick={() => handleDeletePost(post.id)}
                              className="bg-[#e63946] text-white text-[10px] font-bold px-3 py-1.5 rounded-md hover:bg-red-600 transition-colors"
                            >
                              ELIMINAR POST
                            </button>
                          )}
                        </div>

                        <p className="text-gray-300 text-sm leading-relaxed mb-6">
                          {post.content}
                        </p>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleLike(post.id)}
                            className="bg-[#1a2235] hover:bg-[#252f48] px-3 py-1.5 rounded-full flex items-center gap-2 transition-colors border border-gray-800"
                          >
                            <span className="text-red-500 text-xs">❤️</span>
                            <span className="text-xs font-bold">
                              {likes[post.id] || 0}
                            </span>
                          </button>
                        </div>

                        <div className="mt-6">
                          <Comments postId={post.id} isAdmin={isAdmin} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {locked && (
                <div className="text-center py-20 bg-[#121826] rounded-xl border border-gray-800">
                  <h2 className="text-xl font-bold mb-2">Comunidad Privada</h2>
                  <p className="text-gray-400 text-sm">
                    Adquiere acceso para ver el contenido.
                  </p>
                </div>
              )}
            </div>
          )}
        </CommunityTabs>
      </div>
    </main>
  );
}

// --- COMPONENTE DE COMENTARIOS (Simplificado y Estético) ---
function Comments({ postId, isAdmin }: { postId: string; isAdmin: boolean }) {
  const { user } = useAuth();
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
    const { data, error } = await supabase
      .from("comments")
      .insert({
        post_id: postId,
        content: newComment,
        author:
          user.user_metadata?.display_name ||
          user.email?.split("@")[0] ||
          "Miembro",
      })
      .select()
      .single();
    if (!error && data) {
      setComments([...comments, data]);
      setNewComment("");
    }
  }

  return (
    <div className="space-y-3 pt-4 border-t border-gray-800/50">
      {comments.map((c) => (
        <div key={c.id} className="flex justify-between items-center text-xs">
          <p>
            <span className="text-blue-400 font-bold">{c.author}:</span>{" "}
            <span className="text-gray-400">{c.content}</span>
          </p>
          {isAdmin && (
            <button className="text-red-500 font-bold text-[9px] hover:underline">
              BORRAR
            </button>
          )}
        </div>
      ))}
      <div className="flex gap-2 mt-4">
        <input
          className="flex-1 bg-[#0a0e17] border border-gray-800 rounded-md px-3 py-2 text-xs outline-none focus:border-blue-500"
          placeholder="Escribe un comentario..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
        />
        <button
          onClick={add}
          className="bg-blue-600 text-white px-4 py-1 rounded-md text-xs font-bold"
        >
          Ok
        </button>
      </div>
    </div>
  );
}
