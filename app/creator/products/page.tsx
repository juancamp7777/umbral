"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function CreatorProductsPage() {
  const { user, isAdmin } = useAuth();
  const router = useRouter();
  const [myCommunities, setMyCommunities] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [selectedComm, setSelectedComm] = useState("");
  const [loading, setLoading] = useState(false);

  // --- SEGURIDAD Y CARGA DE COMUNIDADES ---
  useEffect(() => {
    async function init() {
      // 1. Protección de ruta
      if (!user && !isAdmin) {
        router.push("/login");
        return;
      }

      // Verificamos rango de Creador si no es Admin
      if (!isAdmin && user?.user_metadata?.role !== "creador") {
        router.push("/dashboard");
        return;
      }

      // 2. Cargar comunidades que le pertenecen
      const { data } = await supabase
        .from("communities")
        .select("*")
        .eq("owner_id", user?.id);
      setMyCommunities(data || []);
    }
    init();
  }, [user, isAdmin, router]);

  const handleCreateProduct = async () => {
    if (!name || !price || !selectedComm)
      return alert("Por favor, completa todos los campos del umbral.");

    setLoading(true);
    const { error } = await supabase.from("community_products").insert({
      name,
      price: parseFloat(price),
      community_id: selectedComm,
      owner_id: user?.id,
    });

    if (!error) {
      alert("¡Sincronización exitosa! El valor ha sido establecido.");
      router.push("/dashboard");
    } else {
      alert("Error en la matriz: " + error.message);
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-[#050505] text-white pt-32 pb-20 px-6">
      <div className="max-w-xl mx-auto">
        {/* ENCABEZADO */}
        <header className="mb-12 text-center">
          <h1 className="text-4xl md:text-6xl font-black uppercase italic tracking-tighter leading-none mb-4">
            Monetizar <span className="text-blue-500">Umbral</span>
          </h1>
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.5em]">
            Establece el valor de tu conocimiento
          </p>
        </header>

        {/* FORMULARIO PREMIUM */}
        <div className="bg-[#0a0a0a] border border-white/10 p-10 rounded-[40px] shadow-2xl backdrop-blur-3xl space-y-8">
          <div className="space-y-3">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-2">
              Seleccionar Comunidad
            </label>
            <select
              onChange={(e) => setSelectedComm(e.target.value)}
              className="w-full bg-black border border-white/5 p-5 rounded-2xl outline-none focus:border-blue-600 transition-all text-xs font-bold tracking-widest uppercase cursor-pointer appearance-none"
            >
              <option value="">Elegir Destino...</option>
              {myCommunities.map((c) => (
                <option key={c.id} value={c.id} className="bg-black text-white">
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-2">
              Nombre del Acceso
            </label>
            <input
              type="text"
              placeholder="EJ: ACCESO TOTAL MENSUAL"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-black border border-white/5 p-5 rounded-2xl outline-none focus:border-blue-600 transition-all text-xs font-bold tracking-widest uppercase italic"
            />
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-2">
              Precio (USD)
            </label>
            <input
              type="number"
              placeholder="0.00"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full bg-black border border-white/5 p-5 rounded-2xl outline-none focus:border-blue-600 transition-all text-xl font-black italic text-blue-500"
            />
          </div>

          <button
            onClick={handleCreateProduct}
            disabled={loading}
            className="w-full bg-white text-black py-6 rounded-[24px] font-black uppercase text-xs tracking-[0.3em] hover:bg-blue-600 hover:text-white transition-all shadow-xl active:scale-95 disabled:opacity-20"
          >
            {loading ? "CONFIGURANDO..." : "ACTIVAR COBRO"}
          </button>

          <Link
            href="/dashboard"
            className="block text-center text-[9px] font-black text-gray-700 hover:text-white transition-colors uppercase tracking-widest pt-4"
          >
            ← Volver al Centro de Control
          </Link>
        </div>
      </div>
    </main>
  );
}
