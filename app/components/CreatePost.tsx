"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function CreatePost({
  communitySlug,
  user,
  onPostCreated,
}: {
  communitySlug: string;
  user: any;
  onPostCreated: () => void;
}) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!content.trim() || !user) return;
    setLoading(true);
    const name =
      user.user_metadata?.display_name ||
      user.email?.split("@")[0] ||
      "Miembro";

    const { error } = await supabase.from("posts").insert({
      community_slug: communitySlug,
      content,
      author: name,
    });

    setLoading(false);
    if (!error) {
      setContent("");
      onPostCreated();
    }
  }

  return (
    <div className="bg-[#121212] border border-[#2a2a2a] p-6 rounded-3xl shadow-2xl mb-10 transition-all hover:border-[#a855f7]/50">
      <div className="flex gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center font-bold text-white shadow-lg">
          {user?.email?.[0].toUpperCase()}
        </div>
        <textarea
          className="flex-1 bg-[#1a1a1a] text-white p-4 rounded-2xl outline-none resize-none border border-transparent focus:border-blue-500/30 transition-all placeholder:text-gray-600"
          placeholder="¿Qué quieres compartir con la comunidad?"
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </div>
      <div className="flex justify-end mt-4 items-center gap-4">
        <span className="text-xs text-gray-500 italic">
          Presiona Publicar para subir
        </span>
        <button
          onClick={handleCreate}
          disabled={loading || !content.trim()}
          className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-2.5 rounded-xl font-bold transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 shadow-lg shadow-blue-900/20"
        >
          {loading ? "Subiendo..." : "Publicar"}
        </button>
      </div>
    </div>
  );
}
