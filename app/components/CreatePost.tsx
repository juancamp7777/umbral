"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function CreatePost({ communityId }: { communityId: string }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!title || !content) return;

    setLoading(true);

    const { error } = await supabase.from("posts").insert({
      community_id: communityId,
      title,
      content,
      author_name: "Creador",
    });

    setLoading(false);

    if (!error) {
      setTitle("");
      setContent("");
      window.location.reload();
    }
  }

  return (
    <div className="dashboard-card">
      <h3>Nuevo post</h3>

      <input
        className="input"
        placeholder="Título"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <textarea
        className="input"
        placeholder="Escribe el contenido…"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        style={{ minHeight: "120px", marginTop: "12px" }}
      />

      <button
        className="primary-action"
        onClick={handleCreate}
        disabled={loading}
        style={{ marginTop: "12px" }}
      >
        Publicar
      </button>
    </div>
  );
}
