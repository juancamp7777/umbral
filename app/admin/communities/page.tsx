"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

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

  // 🔒 Esperar carga del auth
  useEffect(() => {
    if (!isLoading && !isAdmin) {
      router.push("/");
    }
  }, [isAdmin, isLoading]);

  // 🧠 Generador slug profesional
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

    if (!title || !slug) return;

    setLoading(true);
    setSuccess("");

    const { error } = await supabase
      .from("communities")
      .insert({
        title,
        slug,
        description,
        category,
        is_premium: isPremium
      });

    if (!error) {
      setSuccess("Comunidad creada correctamente");

      setTitle("");
      setSlug("");
      setDescription("");
      setCategory("");
      setIsPremium(false);
    }

    setLoading(false);
  }

  // 🔥 Spinner mientras carga auth
  if (isLoading) {
    return <p style={{ padding: 40 }}>Cargando panel admin...</p>;
  }

  return (
    <main className="admin-page">

      <h1>Crear Comunidad</h1>

      <div className="admin-form">

        <label>Título</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <label>Slug (automático)</label>
        <input
          value={slug}
          disabled
        />

        <label>Descripción</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <label>Categoría</label>
        <input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />

        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={isPremium}
            onChange={(e) => setIsPremium(e.target.checked)}
          />
          Comunidad Premium
        </label>

        <button
          className="button-primary"
          onClick={handleCreateCommunity}
          disabled={loading}
        >
          {loading ? "Creando..." : "Crear comunidad"}
        </button>

        {success && (
          <p className="admin-success">{success}</p>
        )}

      </div>

    </main>
  );
}
