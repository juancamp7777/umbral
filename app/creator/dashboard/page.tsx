"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorDashboard() {
  const { user, role, isCreator, isLoading } = useAuth();

  const [stats, setStats] = useState<any>(null);
  const [communities, setCommunities] = useState<any[]>([]);

  useEffect(() => {
    if (!user || !isCreator) return;

    async function loadCommunities() {
      let query = supabase.from("communities").select("*");

      if (role !== "admin") {
        query = query.eq("creator_id", user.id);
      }

      const { data } = await query;
      setCommunities(data || []);
    }

    async function loadStats() {
      try {
        const res = await fetch("/api/dashboard/creator", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorId: user.id }),
        });

        const data = await res.json();
        setStats(data);
      } catch {
        setStats(null);
      }
    }

    loadCommunities();
    loadStats();
  }, [user, role, isCreator]);

  if (isLoading) return <p>Cargando sesión...</p>;
  if (!isCreator) return <p>No autorizado</p>;

  return (
    <main className="admin-page">
      <h1>Dashboard Creador</h1>

      {stats && (
        <div className="dashboard-card">
          <h3>Ingresos Totales</h3>
          <strong>${stats.totalRevenue}</strong>
        </div>
      )}

      <h2>Mis Comunidades</h2>

      {communities.length === 0 && <p>No tienes comunidades creadas.</p>}

      {communities.map((c) => (
        <div key={c.id} className="dashboard-card">
          <strong>{c.title}</strong>
        </div>
      ))}
    </main>
  );
}
