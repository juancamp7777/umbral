"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorCommunitiesPage() {
  const { user, isCreator, isLoading } = useAuth(); // Usamos isCreator
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  // 🔒 Seguridad: Si no es creador, fuera.
  useEffect(() => {
    if (!isLoading && !isCreator) {
      router.push("/");
    }
  }, [isCreator, isLoading, router]);

  function generateSlug(text: string) {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-");
  }

  useEffect(() => {
    setSlug(generateSlug(title));
  }, [title]);

  async function handleCreateCommunity() {
    if (!title || !slug || !user) return;

    setLoading(true);
    setSuccess("");

    const { error } = await supabase.from("communities").insert({
      title,
      slug,
      description,
      category,
      owner_id: user.id, // Se asigna automáticamente al creador logueado
      is_premium: false, // Por defecto empezamos en gratis hasta que validemos pago a Umbral
    });

    if (!error) {
      setSuccess("¡Tu comunidad ha sido lanzada con éxito!");
      setTitle("");
      // Redirigir al dashboard después de 2 segundos
      setTimeout(() => router.push("/creator/dashboard"), 2000);
    } else {
      alert("Error: " + error.message);
    }

    setLoading(false);
  }

  if (isLoading) return <p className="p-10">Cargando ecosistema...</p>;

  return (
    <main className="p-8 max-w-2xl mx-auto bg-white rounded-2xl shadow-sm mt-10 border border-gray-100">
      <h1 className="text-3xl font-bold mb-2">Crear nueva Comunidad</h1>
      <p className="text-gray-500 mb-8">
        Estás a un paso de construir tu propia nación digital.
      </p>

      <div className="space-y-6">
        <div>
          <label className="block font-medium mb-1">
            Nombre de la comunidad
          </label>
          <input
            className="w-full p-3 border rounded-lg"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej: Cocina Pro"
          />
        </div>

        <div>
          <label className="block font-medium mb-1">URL (Automática)</label>
          <input
            className="w-full p-3 border rounded-lg bg-gray-50 text-gray-400"
            value={slug}
            disabled
          />
        </div>

        <div>
          <label className="block font-medium mb-1">Descripción</label>
          <textarea
            className="w-full p-3 border rounded-lg"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        <button
          className="w-full bg-blue-600 text-white p-4 rounded-xl font-bold hover:bg-blue-700 transition"
          onClick={handleCreateCommunity}
          disabled={loading}
        >
          {loading ? "Lanzando..." : "Crear Comunidad"}
        </button>

        {success && (
          <p className="text-green-600 text-center font-medium">{success}</p>
        )}
      </div>
    </main>
  );
}
