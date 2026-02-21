"use client";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useEffect, useState, useCallback } from "react"; // Añadido useCallback
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import CommunityTabs from "../components/CommunityTabs";
import CreatePost from "@/components/CreatePost";

export default function CommunityPage() {
  const params = useParams();
  // Aseguramos que el slug sea un string limpio
  // El "|| ''" asegura que si es undefined, se convierta en un texto vacío
  const slug =
    (Array.isArray(params?.slug) ? params.slug[0] : params?.slug) || "";

  const { user, isAdmin } = useAuth();
  const { t } = useLang();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<any[]>([]);
  const [hasAccess, setHasAccess] = useState(false);

  // --- CARGAR POSTS (Memorizado para evitar bucles) ---
  const loadPosts = useCallback(async () => {
    if (!slug) return;
    setLoadingPosts(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug) // IMPORTANTE: Verifica que esta columna exista en tu tabla 'posts'
      .order("created_at", { ascending: false });

    if (!error && data) {
      setPosts(data);
      loadLikes(data);
    }
    setLoadingPosts(false);
  }, [slug]);

  // --- CARGAR COMUNIDAD ---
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
        console.error("Error cargando comunidad:", error);
      }
    }
    loadCommunity();
  }, [slug]);

  // --- CARGAR ACCESO Y PRODUCTOS ---
  useEffect(() => {
    if (!community) return;

    async function checkAccess() {
      if (isAdmin) {
        setHasAccess(true);
        return;
      }
      if (!user) return;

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
  }, [community, isAdmin, user, loadPosts]);

  // --- LIKES ---
  async function loadLikes(postsData: any[]) {
    const ids = postsData.map((p) => p.id);
    if (ids.length === 0) return;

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

  async function handleLike(postId: string) {
    if (!user) return alert("Debes iniciar sesión");
    const { error } = await supabase
      .from("post_likes")
      .insert({ post_id: postId, user_id: user.id }); // Añadido user_id
    if (!error) loadPosts();
  }

  if (!community)
    return (
      <main className="flex h-screen items-center justify-center bg-[#050505] text-white font-black uppercase tracking-[0.4em] animate-pulse">
        Abriendo Umbral...
      </main>
    );

  const locked = community.is_premium && !hasAccess && !isAdmin;

  return (
    <main className="min-h-screen bg-[#050505] text-white pb-20">
      {/* Hero Rediseñado */}
      <div className="relative border-b border-white/5 bg-gradient-to-b from-blue-600/10 to-transparent pt-24 pb-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-end gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-3xl bg-blue-600 flex items-center justify-center text-3xl font-black shadow-2xl shadow-blue-600/20">
                {community.title[0]}
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-black tracking-tighter italic uppercase">
                  {community.title}
                </h1>
                {community.is_premium && (
                  <span className="inline-block mt-1 bg-blue-600/20 text-blue-400 text-[10px] font-black uppercase px-2 py-1 rounded-md border border-blue-500/30 tracking-widest">
                    Acceso Premium
                  </span>
                )}
              </div>
            </div>
            <p className="text-gray-400 max-w-xl text-lg font-medium leading-relaxed italic">
              {community.description}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {locked ? (
          /* Muro de Pago */
          <div className="max-w-4xl mx-auto py-10">
            <div className="bg-white/[0.02] border border-white/10 rounded-[50px] p-12 text-center backdrop-blur-3xl">
              <div className="inline-flex items-center justify-center h-20 w-20 rounded-3xl bg-blue-600 mb-8 shadow-2xl shadow-blue-600/40">
                <span className="text-3xl">💎</span>
              </div>
              <h2 className="text-4xl font-black mb-4 italic uppercase tracking-tighter">
                Contenido Bloqueado
              </h2>
              <p className="text-gray-400 mb-12 max-w-sm mx-auto">
                Esta comunidad es privada. Elige un plan para desbloquear el
                conocimiento.
              </p>

              <div className="grid md:grid-cols-2 gap-6">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="bg-[#0a0a0a] border border-white/5 p-8 rounded-[40px] text-left"
                  >
                    <h4 className="text-xs font-black text-blue-400 uppercase mb-2">
                      {product.name}
                    </h4>
                    <div className="text-3xl font-black mb-6">
                      ${product.price}
                    </div>
                    <button className="w-full bg-white text-black py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-gray-200 transition-all">
                      Adquirir Pase
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Contenido Abierto */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-9 space-y-12">
              <CommunityTabs>
                {(tab) => (
                  <div className="space-y-8">
                    {tab === "feed" && (
                      <>
                        <CreatePost
                          communitySlug={slug}
                          user={user}
                          onPostCreated={loadPosts}
                        />
                        {posts.map((post) => (
                          <article
                            key={post.id}
                            className="bg-[#0a0a0a] border border-white/5 p-8 rounded-[40px]"
                          >
                            <h4 className="font-black text-blue-400 mb-2">
                              {post.author}
                            </h4>
                            <p className="text-gray-300 text-lg leading-relaxed">
                              {post.content}
                            </p>
                            <div className="mt-6 pt-6 border-t border-white/5">
                              <Comments postId={post.id} />
                            </div>
                          </article>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </CommunityTabs>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

// Subcomponente de comentarios simplificado para evitar errores
function Comments({ postId }: { postId: string }) {
  const [comments, setComments] = useState<any[]>([]);
  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("comments")
        .select("*")
        .eq("post_id", postId);
      setComments(data || []);
    }
    load();
  }, [postId]);

  return (
    <div className="space-y-3">
      {comments.map((c) => (
        <div key={c.id} className="text-sm">
          <span className="font-bold text-gray-500">{c.author}: </span>
          <span className="text-gray-400">{c.content}</span>
        </div>
      ))}
    </div>
  );
}
