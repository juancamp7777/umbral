"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { translations } from "../../lib/languages";

export default function CreatorProductsPage() {
  const { user, isAdmin } = useAuth();
  const router = useRouter();
  const [myCommunities, setMyCommunities] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [selectedComm, setSelectedComm] = useState("");
  const [selectedResource, setSelectedResource] = useState("");
  const [price, setPrice] = useState("");
  const [loading, setLoading] = useState(false);

  const [lang, setLang] = useState<"es" | "en">("es");
  const t = translations[lang];

  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);

    async function loadInitialData() {
      if (!user && !isAdmin) {
        router.push("/login");
        return;
      }

      let query = supabase.from("communities").select("*");
      if (!isAdmin) query = query.eq("owner_id", user?.id);

      const { data } = await query;
      setMyCommunities(data || []);
    }
    loadInitialData();
  }, [user, isAdmin, router]);

  useEffect(() => {
    async function loadResources() {
      if (!selectedComm) {
        setResources([]);
        return;
      }

      const { data } = await supabase
        .from("community_resources")
        .select("*")
        .eq("community_id", selectedComm);

      setResources(data || []);
    }
    loadResources();
  }, [selectedComm]);

  const handleCreateProduct = async () => {
    if (!selectedResource || !price || !selectedComm) {
      alert(
        lang === "es"
          ? "Falta elegir el recurso o el precio."
          : "Missing info.",
      );
      return;
    }

    setLoading(true);

    // 🛡️ REPARACIÓN ALPHA: Sincronizamos con los nombres reales de tus columnas
    const { error } = await supabase.from("community_products").insert({
      community_id: selectedComm, // Columna existente
      name: selectedResource, // Usamos el ID del recurso como nombre por ahora
      price: parseFloat(price), // Columna existente
      billing_type: "one_time", // Valor obligatorio para tu esquema
      creator_id: user?.id, // Columna existente
    });

    if (!error) {
      alert(lang === "es" ? "¡Suministro Monetizado!" : "Supply Monetized!");
      router.push("/explore");
    } else {
      console.error(error);
      alert("Error de Sincronía: " + error.message);
    }
    setLoading(false);
  };
  return (
    <main className="min-h-screen bg-transparent text-white pt-32 pb-20 px-6 font-sans relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/5 blur-[120px]" />

      <div className="max-w-xl mx-auto relative z-10">
        <header className="mb-12 text-center space-y-4">
          <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-none">
            {lang === "es" ? "MONETIZAR" : "MONETIZE"}{" "}
            <span className="text-blue-500 text-shadow-glow">CONTENIDO</span>
          </h1>
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.5em] opacity-60">
            {lang === "es"
              ? "VALORIZA TUS ARCHIVOS Y CARPETAS"
              : "VALUE YOUR FILES AND FOLDERS"}
          </p>
        </header>

        <div className="bg-[#0a0a0a] border border-white/5 p-12 rounded-[50px] shadow-2xl backdrop-blur-3xl space-y-10">
          <div className="space-y-4">
            <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] ml-2">
              {lang === "es" ? "1. ELEGIR COMUNIDAD" : "1. CHOOSE COMMUNITY"}
            </label>
            <select
              onChange={(e) => setSelectedComm(e.target.value)}
              className="w-full bg-black border border-white/10 p-6 rounded-2xl outline-none focus:border-blue-600 transition-all text-xs font-bold tracking-widest uppercase cursor-pointer text-white italic"
            >
              <option value="">
                {lang === "es" ? "--- SELECCIONAR ---" : "--- SELECT ---"}
              </option>
              {myCommunities.map((c) => (
                <option key={c.id} value={c.id}>
                  {/* 🛡️ FIX: Encadenamiento opcional para evitar crash */}
                  {c.title?.toUpperCase() || "SIN TÍTULO"}
                </option>
              ))}
            </select>
          </div>

          {/* SELECCIONAR RECURSO (DINÁMICO) */}
          <div className="space-y-4">
            <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] ml-2">
              {lang === "es"
                ? "2. ELEGIR ARCHIVO / CARPETA"
                : "2. CHOOSE FILE / FOLDER"}
            </label>
            <select
              disabled={!selectedComm}
              onChange={(e) => setSelectedResource(e.target.value)}
              className="w-full bg-black border border-white/10 p-6 rounded-2xl outline-none focus:border-blue-600 transition-all text-xs font-bold tracking-widest uppercase cursor-pointer text-white italic disabled:opacity-30"
            >
              <option value="">
                {lang === "es"
                  ? "--- VER RECURSOS ---"
                  : "--- VIEW RESOURCES ---"}
              </option>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {/* 🛡️ CORRECCIÓN ALPHA: Usamos 'title' que es el nombre real en Supabase */}
                  {r.title?.toUpperCase() || "SIN TÍTULO"}
                </option>
              ))}
            </select>
            {selectedComm && resources.length === 0 && (
              <p className="text-[9px] text-red-500 font-black uppercase ml-2 tracking-tighter">
                {t.cpNoResources}
              </p>
            )}
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] ml-2">
              {lang === "es" ? "3. PRECIO (USD)" : "3. PRICE (USD)"}
            </label>
            <div className="relative">
              <span className="absolute left-6 top-1/2 -translate-y-1/2 text-blue-600 font-black text-xl">
                $
              </span>
              <input
                type="number"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-black border border-white/10 p-6 pl-12 rounded-2xl outline-none focus:border-blue-600 transition-all text-3xl font-black italic text-white"
              />
            </div>
          </div>

          <button
            onClick={handleCreateProduct}
            disabled={loading || !selectedResource}
            className="w-full bg-blue-600 text-white py-7 rounded-[22px] font-black uppercase text-[11px] tracking-[0.4em] hover:bg-white hover:text-black transition-all duration-500 shadow-2xl active:scale-95 disabled:opacity-20"
          >
            {loading
              ? "..."
              : lang === "es"
                ? "ESTABLECER PRECIO"
                : "SET PRICE"}
          </button>

          <Link
            href="/explore"
            className="block text-center text-[9px] font-black text-gray-700 hover:text-blue-400 transition-colors uppercase tracking-[0.3em] pt-4"
          >
            ← {lang === "es" ? "VOLVER AL EXPLORE" : "BACK TO EXPLORE"}
          </Link>
        </div>
      </div>
    </main>
  );
}
