"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorDashboard() {
  const { user } = useAuth();
  const [communities, setCommunities] = useState<any[]>([]);

  useEffect(() => {
    // Si no hay ID de usuario aún, no pedimos nada a Supabase
    if (!user?.id) return;

    async function loadCommunities() {
      const { data, error } = await supabase
        .from("communities")
        .select("*")
        .eq("creator_id", user.id);

      if (error) {
        console.error("Error cargando comunidades:", error.message);
        return;
      }
      setCommunities(data || []);
    }

    loadCommunities();
  }, [user?.id]); // Usamos el ID como dependencia para que sea exacto

  return (
    <main className="admin-page">
      <h1>Dashboard Creator</h1>
      <h2>Mis Comunidades</h2>

      {communities.length === 0 ? (
        <p>Aún no tienes comunidades creadas.</p>
      ) : (
        communities.map((c) => (
          <div key={c.id} className="dashboard-card">
            <strong>{c.title}</strong>
          </div>
        ))
      )}
    </main>
  );
}
