"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

// Añadimos 'user' y 'onPostCreated' para que se hable con la página principal
export default function CreatePost({
  communitySlug,
  user,
  onPostCreated,
}: {
  communitySlug: string;
  user: any;
  onPostCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!content || !user) return; // El título ahora es opcional si quieres

    setLoading(true);

    // Sacamos el nombre real del usuario de sus metadatos
    const name =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";

    const { error } = await supabase.from("posts").insert({
      community_slug: communitySlug, // Usamos el slug en lugar del ID
      title: title || "Publicación",
      content,
      author: name, // Cambiamos author_name por author para que coincida con tu tabla
    });

    setLoading(false);

    if (!error) {
      setTitle("");
      setContent("");
      // EN LUGAR DE RELOAD: Avisamos al padre que refresque solo los datos
      onPostCreated();
    } else {
      alert("Error: " + error.message);
    }
  }

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-6">
      <h3 className="text-black font-bold mb-3">Nuevo post</h3>

      <input
        className="w-full bg-gray-50 p-2 rounded-lg outline-none border border-gray-100 text-black mb-2"
        placeholder="Título (opcional)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <textarea
        className="w-full bg-gray-50 p-4 rounded-xl outline-none resize-none border border-transparent focus:border-blue-300 transition-all text-black"
        placeholder="Escribe el contenido…"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        style={{ minHeight: "120px" }}
      />

      <button
        className="bg-blue-600 text-white px-8 py-2 rounded-full font-bold mt-3 disabled:opacity-50"
        onClick={handleCreate}
        disabled={loading}
      >
        {loading ? "Publicando..." : "Publicar"}
      </button>
    </div>
  );
}
