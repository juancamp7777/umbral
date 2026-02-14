"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function CreatorProductsPage() {
  const { user, isAuthenticated, role, isLoading } = useAuth();
  const router = useRouter();

  const [communities, setCommunities] = useState<any[]>([]);
  const [selectedCommunity, setSelectedCommunity] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [billingType, setBillingType] = useState("subscription");
  const [success, setSuccess] = useState("");

  // 🔥 PROTECCIÓN CORRECTA
  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.replace("/login");
        return;
      }

      if (role !== "creator" && role !== "admin") {
        router.replace("/");
      }
    }
  }, [isAuthenticated, role, isLoading, router]);

  useEffect(() => {
    if (!user) return;

    async function loadCommunities() {
      const { data } = await supabase
        .from("communities")
        .select("id, title")
        .eq("creator_id", user.id);

      setCommunities(data || []);
    }

    loadCommunities();
  }, [user]);

  async function handleCreateProduct() {
    if (!selectedCommunity || !name || !price || !user) return;

    const { error } = await supabase.from("community_products").insert({
      community_id: selectedCommunity,
      creator_id: user.id,
      name,
      description,
      price: Number(price),
      billing_type: billingType,
    });

    if (!error) {
      setSuccess("Producto creado correctamente");
      setName("");
      setDescription("");
      setPrice("");
    }
  }

  if (isLoading) return <p>Cargando...</p>;
  if (!isAuthenticated) return null;

  return (
    <main className="admin-page">
      <h1>Crear Producto</h1>

      <div className="admin-form">
        <label>Comunidad</label>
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

        <label>Nombre del producto</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />

        <label>Descripción</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <label>Precio USD</label>
        <input
          type="number"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />

        <label>Tipo de cobro</label>
        <select
          value={billingType}
          onChange={(e) => setBillingType(e.target.value)}
        >
          <option value="subscription">Suscripción</option>
          <option value="one_time">Pago único</option>
        </select>

        <button className="button-primary" onClick={handleCreateProduct}>
          Crear producto
        </button>

        {success && <p>{success}</p>}
      </div>
    </main>
  );
}
