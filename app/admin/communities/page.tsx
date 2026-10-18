"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { translations } from "../../lib/languages";

export default function AdminCommunitiesPage() {
  const { isAdmin, isLoading } = useAuth();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  // Datos temporales para el Dashboard de Niveles
  // Ahora empezamos en 0 para que la base de datos mande
  const [activeMembers, setActiveMembers] = useState(0); // Ejemplo: el usuario tiene 75 miembros
  const profile = { rank_level: 1, active_members_count: activeMembers };
  // LÓGICA DE IDIOMA
  const [lang, setLang] = useState<"es" | "en">("es");
  // 🛡️ SENSOR DE INVENTARIO DE NODOS
  const [communityCount, setCommunityCount] = useState(0);
  const t = translations[lang];

  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);

    if (!isLoading && !isAdmin) {
      router.push("/");
    }
  }, [isAdmin, isLoading, router]);

  useEffect(() => {
    const generated = title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-");
    setSlug(generated);
  }, [title]);
  // 1. Nueva función para contar miembros reales
  async function fetchRealMembers() {
    // Corregimos la desestructuración para evitar el error de tu imagen 143706
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) return;

    // Ajustamos 'creator_id' por 'user_id' según tu captura de Supabase
    const { count, error } = await supabase
      .from("subscriptions")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id) // <--- Cambiado a user_id
      .eq("status", "active");

    if (!error && count !== null) {
      setActiveMembers(count);
    }
  }

  // 2. Ejecutar la función al cargar
  useEffect(() => {
    if (isAdmin) {
      fetchRealMembers();
      fetchCommunityInventory(); // <--- ⚡ AÑADE ESTA LÍNEA AQUÍ
    }
  }, [isAdmin]);


  // 🛡️ PROTOCOLO DE AUDITORÍA DE INVENTARIO
  async function fetchCommunityInventory() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Contamos cuántas comunidades tienen a este usuario como dueño
    const { count, error } = await supabase
      .from("communities")
      .select("*", { count: "exact", head: true })
      .eq("owner_id", user.id); // Asegúrate de que la columna sea 'owner_id' o 'creator_id'

    if (!error && count !== null) {
      setCommunityCount(count);
    }
  }
// --- FUNCIÓN DE CREACIÓN CORREGIDA ---
  async function handleCreateCommunity() {
    if (!title || !slug) return;
    setLoading(true);
    setSuccess("");

    // 1. Obtenemos autoridad una sola vez para todo el proceso
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return alert("Error de autoridad: Usuario no detectado");
    }

    // 🛑 BLINDAJE DE LA 6TA COMUNIDAD (Protocolo Búnker)
    if (communityCount >= 5) {
      const { data: pendingData, error: pendingError } = await supabase
        .from("pending_communities")
        .insert({
          user_id: user.id,
          title,
          slug,
          description,
          category,
          is_premium: isPremium
        })
        .select()
        .single();

      if (pendingError) {
        console.error("Fallo en búnker:", pendingError);
        alert("Error de comunicación con el búnker de tránsito");
        setLoading(false);
        return;
      }

      router.push(`/membership?price=10.00&type=extra_node&pending_id=${pendingData.id}`);
      return;
    }

    // --- FLUJO NOMINAL (Primeras 5 comunidades) ---
    // 🛡️ AQUÍ CORREGIMOS: Añadimos 'owner_id' para que la comunidad no sea huérfana
    const { error } = await supabase.from("communities").insert({
      title,
      slug,
      description,
      category,
      is_premium: isPremium,
      owner_id: user.id, // <--- Misión Crítica: Conexión de propiedad
    });

    if (!error) {
      setSuccess(t.adminSuccess);
      setTitle("");
      setDescription("");
      setCategory(""); // Limpiamos categoría también
      setIsPremium(false);
      setCommunityCount(prev => prev + 1);
    } else {
      console.error("Error al crear:", error);
      alert("Error de integridad: " + error.message);
    }
    setLoading(false);
  }

  if (isLoading) {
    return (
      <div className="h-screen bg-[#050505] flex items-center justify-center text-[10px] font-black tracking-[1em] uppercase animate-pulse text-blue-500">
        {lang === "es"
          ? "AUTENTICANDO AUTORIDAD..."
          : "AUTHENTICATING AUTHORITY..."}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-transparent text-white pt-32 pb-20 px-6 font-sans relative overflow-hidden">
      {/* --- EL AURA DEL ARQUITECTO --- */}
      <div className="absolute top-0 right-0 h-[600px] w-[600px] bg-blue-600/5 blur-[150px] -z-10" />
      <div className="max-w-4xl mx-auto relative z-10">
        <header className="mb-16 border-l-4 border-blue-600 pl-8 space-y-2">
          <h1 className="text-6xl md:text-7xl font-black uppercase italic tracking-tighter leading-none">
            {t.adminPanel}
          </h1>
          <p className="text-gray-500 text-[10px] uppercase tracking-[0.5em] font-black opacity-60">
            {t.adminSubtitle}
          </p>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 bg-[#0a0a0a] p-10 md:p-16 rounded-[50px] border border-white/5 shadow-2xl backdrop-blur-3xl">
       {/* 🚀 COLUMNA IZQUIERDA BLINDADA Y COMPLETA */}
<div className="space-y-10">
  <div className="group">
    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 mb-4 block ml-2">
      {t.adminVisualId}
    </label>
    <input
      className="w-full bg-black border border-white/10 p-5 rounded-2xl outline-none focus:border-blue-600 transition-all text-xl italic font-black placeholder:text-gray-800"
      placeholder={t.adminPlaceholderTitle}
      value={title}
      onChange={(e) => setTitle(e.target.value)}
    />
  </div>

  {/* ⚡ ESTA ES LA PIEZA CLAVE QUE COMPLETA EL NÚCLEO */}
  <div className="group">
    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 mb-4 block ml-2">
      CATEGORÍA DEL NODO
    </label>
    <input
      className="w-full bg-black border border-white/10 p-5 rounded-2xl outline-none focus:border-blue-600 transition-all text-sm font-bold italic"
      placeholder="Ej: Trading, IA, Gaming..."
      value={category}
      onChange={(e) => setCategory(e.target.value)}
    />
  </div>

  <div className="group">
    <label className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-700 mb-4 block ml-2">
      {t.adminNetworkDir}
    </label>
    <input
      className="w-full bg-black/40 border border-white/5 p-5 rounded-2xl text-blue-900/50 font-mono text-[10px] tracking-widest cursor-not-allowed uppercase"
      value={slug}
      disabled
    />
  </div>
</div>

          {/* COLUMNA DERECHA */}
          <div className="space-y-10">
            <div className="group">
              <label className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 mb-4 block ml-2">
                {t.adminPurpose}
              </label>
              <textarea
                className="w-full bg-black border border-white/10 p-5 rounded-2xl outline-none focus:border-blue-600 transition-all h-36 resize-none text-sm font-bold italic"
                placeholder={t.adminPlaceholderDesc}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div
              onClick={() => setIsPremium(!isPremium)}
              className="flex items-center justify-between bg-black/60 p-6 rounded-3xl border border-white/5 group hover:border-blue-500/30 transition-all cursor-pointer select-none"
            >
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 group-hover:text-blue-400 transition-colors">
                {t.adminPremiumStatus}
              </span>

              <div className="relative inline-flex items-center">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={isPremium}
                  readOnly
                />
                <div className="w-11 h-6 bg-white/10 rounded-full peer peer-checked:bg-blue-600 transition-all after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-gray-400 after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full peer-checked:after:bg-white shadow-inner"></div>
              </div>
            </div>
          </div>

          {/* BOTÓN FULL WIDTH */}
          <div className="md:col-span-2 pt-8">
            <button
              onClick={handleCreateCommunity}
              disabled={loading}
              className={`w-full text-white p-7 rounded-[24px] font-black uppercase tracking-[0.5em] text-[11px] transition-all duration-700 shadow-[0_0_40px_rgba(147,51,234,0.2)] active:scale-95 disabled:opacity-50 ${
                communityCount >= 5 
                  ? "bg-purple-600 hover:bg-purple-500 shadow-[0_0_40px_rgba(168,85,247,0.4)]" 
                  : "bg-blue-600 hover:bg-white hover:text-black"
              }`}
            >
              {loading
                ? (lang === "es" ? "SINCRONIZANDO..." : "SYNCING...")
                : communityCount >= 5
                  ? (lang === "es" ? "DESBLOQUEAR NODO EXTRA ($10)" : "UNLOCK EXTRA NODE ($10)")
                  : t.adminBtnCreate}
            </button>

            {success && (
              <div className="mt-8 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl animate-in fade-in zoom-in">
                <p className="text-center text-emerald-400 text-[9px] font-black uppercase tracking-[0.4em]">
                  {success}
                </p>
              </div>
            )}
          </div>
        </div>{" "}
        {/* Cierre del Grid */}
      </div>{" "}
      {/* --- DASHBOARD DE NIVELES DE RED (ESTATUS DE EXPANSIÓN) --- */}
      <div className="bg-[#0a0a0a] border-t-4 border-blue-600 p-10 rounded-[40px] shadow-2xl mt-12 animate-in fade-in slide-in-from-bottom-10 duration-1000">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500">
              {t.rankTitle || "ESTATUS DE EXPANSIÓN"}
            </h4>
            <h2 className="text-3xl font-[1000] italic uppercase tracking-tighter mt-2">
              Nivel {profile.rank_level}
            </h2>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-mono text-gray-500 uppercase">
              {t.rankNext || "Siguiente Objetivo"}:{" "}
              {profile.active_members_count < 100 ? "Arquitecto" : "Dominante"}
            </p>
            <p className="text-xl font-black text-white">
              {profile.active_members_count} /{" "}
              {profile.active_members_count < 100 ? 100 : 500}
            </p>
          </div>
        </div>

        {/* BARRA DE PODER */}
        <div className="w-full h-2 bg-white/5 rounded-full mb-4 relative overflow-hidden">
          <div
            className="absolute top-0 left-0 h-full bg-blue-600 shadow-[0_0_20px_rgba(147,51,234,0.6)] transition-all duration-[2000ms] ease-out"
            style={{
              width: `${(profile.active_members_count / (profile.active_members_count < 100 ? 100 : 500)) * 100}%`,
            }}
          />
        </div>

        <p className="text-[9px] font-bold text-gray-600 uppercase tracking-widest text-center mt-6">
          {profile.active_members_count < 100
            ? `Faltan ${100 - profile.active_members_count} miembros para desbloquear beneficios de nivel superior.`
            : "Hito alcanzado. Protocolo de pago disponible."}
        </p>
      </div>
      {/* Cierre del contenedor Max-W */}
    </main>
  );
}
