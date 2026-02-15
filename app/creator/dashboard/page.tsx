"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorDashboard() {
  const { user, role, isLoading } = useAuth();

  const [communities, setCommunities] = useState<any[]>([]);

  // 🔥 PROTECCIÓN SIMPLE Y LIMPIA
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

  // 🔥 CARGAR COMUNIDADES
  useEffect(() => {
    if (!user) return;

    async function loadCommunities() {
      const { data } = await supabase
        .from("communities")
        .select("*")
        .eq("creator_id", user.id);

      if (data) setCommunities(data);
    }

    loadCommunities();
  }, [user]);

  if (isLoading) return <p>Cargando...</p>;
  if (!user) return null;
  if (role !== "creator" && role !== "admin") return null;

  return (
    <main className="admin-page">
      <h1>Dashboard Creator</h1>

      <h2>Mis Comunidades</h2>

      {communities.length === 0 && <p>No tienes comunidades aún.</p>}

      {communities.map((c) => (
        <div key={c.id} className="dashboard-card">
          <strong>{c.title}</strong>
        </div>
      ))}
    </main>
  );
}
