"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorProductsPage() {
  const { user, isCreator, isLoading } = useAuth();

  const [communities, setCommunities] = useState<any[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!user || !isCreator) return;

    async function loadCommunities() {
      const { data } = await supabase
        .from("communities")
        .select("id, title")
        .eq("creator_id", user.id);

      setCommunities(data || []);
    }

    loadCommunities();
  }, [user, isCreator]);

  async function handleCreateProduct() {
    if (!selectedCommunity || !name || !price) return;

    const { error } = await supabase.from("community_products").insert({
      community_id: selectedCommunity,
      creator_id: user.id,
      name,
      description,
      price: Number(price),
      billing_type: "subscription",
    });

    if (!error) {
      setSuccess("Producto creado correctamente");
      setName("");
      setDescription("");
      setPrice("");
    }
  }

  if (isLoading) return <p>Cargando...</p>;
  if (!isCreator) return <p>No autorizado</p>;

  return (
    <main className="admin-page">
      <h1>Crear Producto</h1>

      {communities.length === 0 && <p>No tienes comunidades creadas.</p>}

      <div className="admin-form">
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

        <textarea
          placeholder="Descripción"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <input
          type="number"
          placeholder="Precio"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />

        <button onClick={handleCreateProduct}>Crear producto</button>

        {success && <p>{success}</p>}
      </div>
    </main>
  );
}
