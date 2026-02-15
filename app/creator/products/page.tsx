"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorProductsPage() {
  const { user, role, isLoading } = useAuth();

  const [communities, setCommunities] = useState<any[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      window.location.href = "/login";
      return;
    }

    if (role !== "creator" && role !== "admin") {
      window.location.href = "/";
      return;
    }
  }, [user, role, isLoading]);

  useEffect(() => {
    if (!user) return;

    async function loadCommunities() {
      const { data } = await supabase
        .from("communities")
        .select("id, title")
        .eq("creator_id", user.id);

      if (data) setCommunities(data);
    }

    loadCommunities();
  }, [user]);

  async function handleCreate() {
    if (!selectedCommunity || !name || !price || !user) return;

    await supabase.from("community_products").insert({
      community_id: selectedCommunity,
      creator_id: user.id,
      name,
      price: Number(price),
    });

    setName("");
    setPrice("");
  }

  if (isLoading) return <p>Cargando...</p>;
  if (!user) return null;
  if (role !== "creator" && role !== "admin") return null;

  return (
    <main className="admin-page">
      <h1>Crear Producto</h1>

      <select
        value={selectedCommunity}
        onChange={(e) => setSelectedCommunity(e.target.value)}
      >
        <option value="">Selecciona comunidad</option>

        {communities.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </select>

      <input
        placeholder="Nombre"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <input
        placeholder="Precio"
        type="number"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />

      <button onClick={handleCreate}>Crear</button>
    </main>
  );
}
