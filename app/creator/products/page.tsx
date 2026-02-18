"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";

export default function CreatorProductsPage() {
  const { user } = useAuth();
  const [myCommunities, setMyCommunities] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [selectedComm, setSelectedComm] = useState("");

  useEffect(() => {
    async function loadComms() {
      if (!user) return;
      const { data } = await supabase
        .from("communities")
        .select("*")
        .eq("owner_id", user.id);
      setMyCommunities(data || []);
    }
    loadComms();
  }, [user]);

  const handleCreateProduct = async () => {
    if (!name || !price || !selectedComm)
      return alert("Llena todos los campos");

    const { error } = await supabase.from("community_products").insert({
      name,
      price: parseFloat(price),
      community_id: selectedComm,
      owner_id: user?.id,
    });

    if (!error) {
      alert(
        "¡Producto creado! El botón de pago ya es visible para tus miembros.",
      );
      window.location.href = "/creator/dashboard";
    }
  };

  return (
    <div
      style={{
        padding: "40px",
        maxWidth: "600px",
        margin: "0 auto",
        color: "white",
      }}
    >
      <h1 style={{ fontSize: "24px", marginBottom: "20px" }}>
        Configurar Precio de tu Comunidad
      </h1>

      <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
        <label>¿Para qué comunidad es este precio?</label>
        <select
          onChange={(e) => setSelectedComm(e.target.value)}
          style={{ padding: "10px", borderRadius: "8px", color: "black" }}
        >
          <option value="">Selecciona una comunidad</option>
          {myCommunities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>

        <label>Nombre del acceso (ej: Acceso Total Mensual)</label>
        <input
          type="text"
          placeholder="Ej: Membresía VIP"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ padding: "10px", borderRadius: "8px", color: "black" }}
        />

        <label>Precio (USD)</label>
        <input
          type="number"
          placeholder="Ej: 19.99"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          style={{ padding: "10px", borderRadius: "8px", color: "black" }}
        />

        <button
          onClick={handleCreateProduct}
          style={{
            backgroundColor: "#3b82f6",
            padding: "15px",
            borderRadius: "8px",
            fontWeight: "bold",
            cursor: "pointer",
            border: "none",
            color: "white",
          }}
        >
          Activar Cobro en la Comunidad
        </button>
      </div>
    </div>
  );
}
