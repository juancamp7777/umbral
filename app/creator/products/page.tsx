"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorProductsPage() {
  const { user, role, isLoading } = useAuth();

  const [communities, setCommunities] = useState<any[]>([]);

  // 🔒 PROTECCIÓN SIMPLE SIN REDIRECTS
  if (isLoading) return null;

  if (role !== "creator" && role !== "admin") {
    return <p style={{ padding: 40 }}>No autorizado</p>;
  }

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

  return (
    <main className="admin-page">
      <h1>Crear Producto</h1>

      <h2>Comunidades disponibles:</h2>

      {communities.map((c) => (
        <div key={c.id} className="dashboard-card">
          {c.title}
        </div>
      ))}
    </main>
  );
}
