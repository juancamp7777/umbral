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
                    className="group relative bg-white text-black p-5 rounded-3xl font-bold transition-all hover:scale-[1.02] active:scale-95 shadow-2xl shadow-sky-500/10"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm uppercase tracking-widest">
                        {p.name}
                      </span>
                      <span className="text-xl">${p.price}</span>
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
                      <div className="bg-zinc-900/30 border border-white/5 rounded-[2rem] p-8 focus-within:border-sky-500/50 transition-colors">
                        <textarea
                          value={newPost}
                          onChange={(e) => setNewPost(e.target.value)}
                          placeholder="¿Qué victoria compartes hoy?"
                          className="w-full bg-transparent border-none text-xl font-light outline-none resize-none min-h-[100px] placeholder:text-zinc-700"
                        />
                        <div className="flex justify-end mt-4">
                          <button
                            onClick={handleCreatePost}
                            disabled={posting || !newPost.trim()}
                            className="bg-sky-500 text-black text-[11px] font-black px-8 py-3 rounded-full hover:bg-sky-400 disabled:opacity-30 transition-all uppercase tracking-widest"
                          >
                            {posting ? "Transmitiendo..." : "Publicar Hito"}
                          </button>
                        </div>
                      </div>

                      {/* LISTA DE POSTS */}
                      <div className="space-y-16">
                        {posts.map((post) => (
                          <article
                            key={post.id}
                            className="group border-b border-white/5 pb-16 last:border-0"
                          >
                            <header className="flex items-center gap-4 mb-6">
                              <div className="w-12 h-12 bg-gradient-to-br from-sky-500 to-blue-700 rounded-2xl flex items-center justify-center font-black text-black">
                                {post.author?.[0]}
                              </div>
                              <div>
                                <h4 className="text-base font-bold text-zinc-100">
                                  {post.author}
                                </h4>
                                <span className="text-[10px] font-black text-sky-500 uppercase tracking-widest">
                                  Inversionista de Tiempo
                                </span>
                              </div>
                            </header>
                            <p className="text-xl font-light leading-relaxed text-zinc-300 mb-8 whitespace-pre-wrap">
                              {post.content}
                            </p>
                            <div className="flex items-center gap-6">
                              <button className="flex items-center gap-2 text-zinc-500 hover:text-sky-500 transition-colors">
                                <span className="text-lg">⚡</span>
                                <span className="text-xs font-bold uppercase tracking-widest">
                                  Impacto
                                </span>
                              </button>
                              {isAdmin && (
                                <button
                                  onClick={() => handleDeletePost(post.id)}
                                  className="text-[10px] font-bold text-zinc-700 hover:text-red-500 uppercase tracking-widest"
                                >
                                  Eliminar
                                </button>
                              )}
                            </div>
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
