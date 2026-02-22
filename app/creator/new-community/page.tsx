"use client";

import { useState, useEffect } from "react"; // Corregido: Una sola línea para hooks
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewCommunityPage() {
  const { user, isCreator, isAdmin } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const verifyRealAccess = async () => {
      if (!user) return;

      // Verificación doble: Base de Datos + Contexto
      const { data } = await supabase
        .from("purchases")
        .select("status")
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();

      // Si no hay compra y no es Admin, al muro de pago
      if (!data && !isAdmin) {
        router.push("/membership");
      }
    };

    verifyRealAccess();
  }, [user, isAdmin, router]);

  // PROTECCIÓN VISUAL: Evita parpadeos de formulario si no tiene permiso
  if (!isCreator && !isAdmin) {
    return (
      <div className="h-screen bg-black flex flex-col items-center justify-center text-white px-6">
        <h2 className="text-xl font-black uppercase italic mb-6">
          Acceso Restringido
        </h2>
        <Link
          href="/dashboard"
          className="text-blue-500 text-[10px] font-black uppercase tracking-widest border border-blue-500/30 px-6 py-3 rounded-full"
        >
          Volver al Panel
        </Link>
      </div>
    );
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const cleanSlug = slug.toLowerCase().trim().replace(/\s+/g, "-");

    const { error } = await supabase.from("communities").insert([
      {
        name,
        slug: cleanSlug,
        description,
        owner_id: user?.id,
      },
    ]);

    if (error) {
      alert("Error: Es posible que el nombre o la URL ya estén en uso.");
      setLoading(false);
    } else {
      router.push(`/${cleanSlug}`);
    }
  };

  return (
    <main className="min-h-screen bg-[#050505] text-white flex items-center justify-center px-6">
      <div className="max-w-md w-full">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-black uppercase italic tracking-tighter mb-2">
            Fundar Nuevo Umbral
          </h1>
          <p className="text-gray-500 text-[9px] font-bold uppercase tracking-[0.3em]">
            Establece tu zona de autoridad
          </p>
        </header>

        <form onSubmit={handleCreate} className="space-y-6">
          <div className="space-y-1">
            <label className="text-[9px] font-black uppercase tracking-widest text-blue-500 ml-4">
              Nombre
            </label>
            <input
              className="w-full bg-white/5 border border-white/10 p-5 rounded-3xl outline-none focus:border-blue-500 transition-all italic text-lg"
              placeholder="Nombre del Umbral"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-[9px] font-black uppercase tracking-widest text-blue-500 ml-4">
              Identificador (Slug)
            </label>
            <input
              className="w-full bg-white/5 border border-white/10 p-5 rounded-3xl outline-none focus:border-blue-500 transition-all font-mono text-sm text-gray-400"
              placeholder="url-del-umbral"
              value={slug}
              onChange={(e) =>
                setSlug(
                  e.target.value
                    .toLowerCase()
                    .replace(/\s+/g, "-")
                    .replace(/[^a-z0-9-]/g, ""),
                )
              }
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-[9px] font-black uppercase tracking-widest text-blue-500 ml-4">
              Propósito
            </label>
            <textarea
              className="w-full bg-white/5 border border-white/10 p-5 rounded-3xl outline-none focus:border-blue-500 transition-all text-sm resize-none"
              placeholder="¿Qué transmitirás aquí?"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <button
            disabled={loading}
            className="w-full bg-blue-600 p-5 rounded-3xl font-black uppercase tracking-widest hover:bg-white hover:text-black transition-all duration-500 shadow-2xl shadow-blue-500/10 active:scale-95 disabled:opacity-30"
          >
            {loading ? "Codificando..." : "Establecer Autoridad"}
          </button>
        </form>
      </div>
    </main>
  );
}
