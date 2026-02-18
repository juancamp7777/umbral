"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CommunityPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { user, isAdmin } = useAuth();

  const [posts, setPosts] = useState<any[]>([]);
  const [newPost, setNewPost] = useState("");

  useEffect(() => {
    if (slug) loadPosts();
  }, [slug]);

  async function loadPosts() {
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("community_slug", slug)
      .order("created_at", { ascending: false });

    if (error) console.error("Error cargando posts:", error.message);
    if (data) setPosts(data);
  }

  async function handleCreatePost() {
    if (!newPost.trim()) return alert("Escribe algo primero");
    if (!user) return alert("Debes iniciar sesión para publicar");

    console.log("Intentando publicar...", {
      slug,
      content: newPost,
      user: user.id,
    });

    const { data, error } = await supabase
      .from("posts")
      .insert([
        {
          community_slug: slug,
          content: newPost,
          author: user.user_metadata?.display_name || user.email,
          author_id: user.id,
        },
      ])
      .select();

    if (error) {
      console.error("Error de Supabase:", error);
      alert("Error al publicar: " + error.message);
    } else {
      setNewPost("");
      loadPosts(); // Recargar la lista
      alert("¡Publicado con éxito!");
    }
  }

  async function handleLike(postId: string) {
    if (!user) return alert("Inicia sesión para dar like");

    const { error } = await supabase
      .from("post_likes")
      .insert([{ post_id: postId, user_id: user.id }]);

    if (error) {
      if (error.code === "23505") alert("Ya le diste like a esto");
      else alert("Error al dar like: " + error.message);
    } else {
      loadPosts();
    }
  }

  return (
    <main className="min-h-screen bg-black text-white p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Comunidad: {slug}</h1>

        {/* Formulario de Post */}
        <div className="bg-gray-900 p-4 rounded-xl mb-8 border border-gray-800">
          <textarea
            className="w-full bg-transparent text-white p-2 outline-none"
            placeholder="¿Qué estás pensando?"
            value={newPost}
            onChange={(e) => setNewPost(e.target.value)}
          />
          <button
            onClick={handleCreatePost}
            className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-full font-bold mt-2 transition"
          >
            Publicar
          </button>
        </div>

        {/* Lista de Posts */}
        {posts.map((post) => (
          <div
            key={post.id}
            className="bg-white text-black p-6 rounded-2xl mb-4 shadow-lg"
          >
            <p className="font-bold text-blue-600">{post.author}</p>
            <p className="my-2">{post.content}</p>
            <button onClick={() => handleLike(post.id)} className="text-xl">
              ❤️ <span className="text-sm font-bold">Dar Like</span>
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
