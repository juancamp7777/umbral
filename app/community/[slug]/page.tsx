"use client";

import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import CommunityTabs from "../components/CommunityTabs";

// Tipos para asegurar que no haya errores de compilación
type Tab = "feed" | "events" | "resources" | "members";

export default function CommunityPage() {
  const params = useParams();
  const router = useRouter();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const { user, isAdmin, isCreator } = useAuth();
  const { t } = useLang();

  const [community, setCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [hasAccess, setHasAccess] = useState(false);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [likes, setLikes] = useState<Record<string, number>>({});
  const handleLike = (id: string) =>
    setLikes((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  useEffect(() => {
    if (!slug) return;
    loadInitialData();
  }, [slug, user]);

  async function loadInitialData() {
    setLoading(true);
    // 1. Cargar Comunidad
    const { data: comm } = await supabase
      .from("communities")
      .select("*")
      .eq("slug", slug)
      .single();

    if (comm) {
      setCommunity(comm);

      // 2. Verificar Acceso (Si es Admin, Creador o tiene compra activa)
      if (isAdmin || user?.id === comm.owner_id) {
        setHasAccess(true);
      } else if (user) {
        const { data: purchase } = await supabase
          .from("purchases")
          .select("*")
          .eq("community_id", comm.id)
          .eq("user_id", user.id)
          .eq("status", "active")
          .maybeSingle();
        setHasAccess(!!purchase);
      }

      // 3. Cargar Productos y Posts
      const [prodRes, postRes] = await Promise.all([
        supabase
          .from("community_products")
          .select("*")
          .eq("community_id", comm.id),
        supabase
          .from("posts")
          .select("*")
          .eq("community_slug", slug)
          .order("created_at", { ascending: false }),
      ]);

      setProducts(prodRes.data || []);
      setPosts(postRes.data || []);
    }
    setLoading(false);
  }

  const handlePurchase = async (product: any) => {
    if (!user) return router.push("/login");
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
  };

  if (loading)
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );

  const isLocked = community?.is_premium && !hasAccess;

  return (
    <main className="min-h-screen bg-[#050505] text-white selection:bg-sky-500/30">
      {/* HEADER DE COMUNIDAD */}
      <div className="border-b border-white/5 bg-zinc-900/20 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl font-black tracking-tighter uppercase italic">
                {community.title}
              </h1>
              {community.is_premium && (
                <span className="bg-sky-500 text-[10px] font-black px-3 py-1 rounded-full text-black uppercase tracking-widest">
                  Premium
                </span>
              )}
            </div>
            <p className="text-zinc-400 font-medium max-w-xl leading-relaxed">
              {community.description}
            </p>
          </div>

          {(isAdmin || user?.id === community.owner_id) && (
            <div className="flex gap-3">
              <button className="text-[11px] font-bold border border-white/10 px-5 py-2 rounded-full hover:bg-white hover:text-black transition-all uppercase tracking-widest">
                Configurar
              </button>
              <button className="text-[11px] font-bold border border-red-500/20 text-red-500 px-5 py-2 rounded-full hover:bg-red-500 hover:text-white transition-all uppercase tracking-widest">
                Eliminar
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-16">
        {/* LADO IZQUIERDO: CONTENIDO O MURO DE PAGO */}
        <section>
          {isLocked ? (
            <div className="bg-zinc-900/50 border border-white/5 p-12 rounded-[2.5rem] text-center backdrop-blur-sm">
              <div className="mb-8">
                <span className="text-5xl">🔒</span>
                <h2 className="text-3xl font-black mt-6 tracking-tight">
                  Acceso Exclusivo
                </h2>
                <p className="text-zinc-500 mt-2">
                  Esta comunidad es privada. Elige un plan para desbloquear el
                  conocimiento.
                </p>
              </div>
              <div className="grid gap-4 max-w-sm mx-auto">
                {products.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handlePurchase(p)}
                    className="group relative overflow-hidden bg-gradient-to-b from-white/[0.07] to-transparent border border-white/10 p-8 rounded-[3rem] transition-all hover:scale-[1.03] hover:border-sky-500/50 text-left"
                  >
                    {/* Destello de luz al pasar el mouse */}
                    <div className="absolute -inset-full bg-gradient-to-r from-transparent via-white/5 to-transparent -rotate-45 group-hover:animate-[shimmer_2s_infinite] pointer-events-none" />

                    <div className="relative flex justify-between items-end">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-500 mb-2 block">
                          Acceso Ilimitado
                        </span>
                        <h3 className="text-2xl font-bold tracking-tighter">
                          {p.name}
                        </h3>
                      </div>
                      <div className="text-right">
                        <span className="text-3xl font-black">${p.price}</span>
                        <span className="text-[10px] block opacity-40 uppercase">
                          USD
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <CommunityTabs>
              {(tab: Tab) => (
                <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                  {tab === "feed" && (
                    <div className="space-y-12">
                      {/* EDITOR PROFESIONAL */}
                      <div className="bg-zinc-900/40 border border-white/5 rounded-[2.5rem] p-8 mb-12 backdrop-blur-md focus-within:border-sky-500/30 transition-all shadow-2xl shadow-black/50">
                        <textarea
                          className="w-full bg-transparent text-xl font-light text-white outline-none resize-none placeholder:text-zinc-700 min-h-[120px]"
                          placeholder="¿Qué victoria compartes hoy?"
                          value={newPost}
                          onChange={(e) => setNewPost(e.target.value)}
                        />
                        <div className="flex justify-end mt-4 border-t border-white/[0.03] pt-6">
                          <button
                            className="bg-sky-500 hover:bg-sky-400 text-black px-10 py-3 rounded-full text-[11px] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95 disabled:opacity-20"
                            onClick={handleCreatePost}
                            disabled={posting || !newPost.trim()}
                          >
                            {posting ? "Transmitiendo..." : "Publicar Hito"}
                          </button>
                        </div>
                      </div>

                      {/* LISTA DE POSTS */}
                      <div className="space-y-16">
                        {posts.map((post, index) => (
                          <article
                            key={post.id}
                            className="group relative bg-[#0A0A0A] border border-white/[0.08] p-10 rounded-[3.5rem] mb-10 transition-all duration-500 hover:shadow-[0_0_60px_-15px_rgba(56,189,248,0.15)] overflow-hidden"
                            style={{ animationDelay: `${index * 0.1}s` }} // Cascada de entrada
                          >
                            {/* Reflejo de luz interno (Glassmorphism) */}
                            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent rounded-[2.5rem] pointer-events-none" />

                            <header className="relative flex justify-between items-center mb-8">
                              <div className="flex items-center gap-5">
                                {/* Geometría: El rombo del avatar */}
                                <div className="relative w-12 h-12">
                                  <div className="absolute inset-0 bg-sky-500/20 rotate-45 rounded-xl group-hover:rotate-90 transition-transform duration-1000" />
                                  <div className="relative w-full h-full bg-zinc-900 border border-white/10 rounded-xl flex items-center justify-center text-sky-500 font-black">
                                    {post.author?.[0].toUpperCase()}
                                  </div>
                                </div>

                                <div>
                                  <h4 className="text-sm font-bold text-white tracking-tight">
                                    {post.author}
                                  </h4>
                                  <div className="flex items-center gap-2">
                                    <span className="w-1 h-1 bg-sky-500 rounded-full animate-pulse" />
                                    <p className="text-[9px] uppercase tracking-[0.2em] text-sky-500/70 font-black">
                                      Verified Builder
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <button
                                onClick={() => handleDeletePost(post.id)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold text-zinc-600 hover:text-red-500 uppercase tracking-widest"
                              >
                                Eliminar
                              </button>
                            </header>

                            <div className="relative text-lg font-light leading-relaxed text-zinc-300 mb-8 pl-2">
                              {post.content}
                            </div>

                            <footer className="relative flex items-center gap-6 pt-6 border-t border-white/[0.03]">
                              <button
                                onClick={() => handleLike(post.id)}
                                className="flex items-center gap-3 px-5 py-2.5 bg-white/[0.03] hover:bg-sky-500/10 rounded-full transition-all group/impact"
                              >
                                <span className="text-lg group-hover:scale-125 transition-transform group-active:scale-90">
                                  ⚡
                                </span>
                                <span className="text-[10px] font-black uppercase tracking-[0.1em] text-zinc-500 group-hover:text-sky-500">
                                  Impacto {likes[post.id] || 0}
                                </span>
                              </button>
                            </footer>
                          </article>
                        ))}
                      </div>
                    </div>
                  )}
                  {tab !== "feed" && (
                    <div className="py-20 text-center text-zinc-600 italic">
                      Módulo de {tab} cargando...
                    </div>
                  )}
                </div>
              )}
            </CommunityTabs>
          )}
        </section>

        {/* LADO DERECHO: BARRA DE ESTATUS */}
        <aside className="hidden lg:block space-y-8">
          <div className="bg-zinc-900/30 border border-white/5 p-8 rounded-[2rem]">
            <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em] mb-6">
              Mi Perfil
            </h3>
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-xs">
                {user?.email?.[0].toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-bold truncate w-32">{user?.email}</p>
                <p className="text-[9px] text-sky-500 font-black uppercase tracking-widest">
                  Miembro Verificado
                </p>
              </div>
            </div>
          </div>

          <div className="p-8">
            <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em] mb-6">
              Próximos Pasos
            </h3>
            <ul className="space-y-4">
              <li className="flex gap-3 text-xs text-zinc-400 italic">
                <span className="text-sky-500">→</span> Completar perfil de
                fundador
              </li>
              <li className="flex gap-3 text-xs text-zinc-400 italic">
                <span className="text-sky-500">→</span> Primer post en comunidad
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </main>
  );

  // Funciones de lógica mantenidas de tu código original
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
    });
    if (!error) {
      setNewPost("");
      loadInitialData();
    }
    setPosting(false);
  }

  async function handleDeletePost(postId: string) {
    if (!confirm("¿Eliminar este post definitivamente?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (!error) setPosts((prev) => prev.filter((p) => p.id !== postId));
  }
}
