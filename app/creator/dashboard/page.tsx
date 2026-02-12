"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorDashboard() {
  const { user, role, isLoading } = useAuth();

  const [stats, setStats] = useState<any>(null);
  const [balance, setBalance] = useState<any>(null);
  const [communities, setCommunities] = useState<any[]>([]);

  // ✅ BORRAR COMUNIDAD
  async function deleteCommunity(id: string) {
    await fetch("/api/community/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ communityId: id }),
    });

    location.reload();
  }

  // ✅ PROTEGER RUTA
  useEffect(() => {
    if (!isLoading && user && role !== "creator" && role !== "admin") {
      window.location.href = "/";
    }
  }, [user, role, isLoading]);

  // ✅ CARGAR DATA
  useEffect(() => {
    if (!user) return;

    async function loadAll() {
      // 🔥 BALANCE
      const { data: balanceData } = await supabase
        .from("creator_balances")
        .select("*")
        .eq("creator_id", user.id)
        .single();

      setBalance(balanceData);

      // 🔥 COMUNIDADES
      const { data: communitiesData } = await supabase
        .from("communities")
        .select("*")
        .eq("creator_id", user.id);

      setCommunities(communitiesData || []);

      // 🔥 STATS
      const res = await fetch("/api/dashboard/creator", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          creatorId: user.id,
        }),
      });

      const statsData = await res.json();
      setStats(statsData);
    }

    loadAll();
  }, [user]);

  if (isLoading) return <p>Cargando sesión...</p>;
  if (!stats) return <p>Cargando dashboard...</p>;

  return (
    <main className="admin-page">
      <h1>Dashboard del Creador</h1>

      <div className="dashboard-grid">
        {balance && (
          <div className="dashboard-card">
            <h3>Balance Disponible</h3>
            <strong>${balance.available_balance}</strong>
          </div>
        )}

        <div className="dashboard-card">
          <h3>Ingresos Totales</h3>
          <strong>${stats.totalRevenue}</strong>
        </div>

        <div className="dashboard-card">
          <h3>Miembros Activos</h3>
          <strong>{stats.activeMembers}</strong>
        </div>
      </div>

      <h2>Mis Comunidades</h2>

      {communities.length === 0 && <p>No tienes comunidades aún.</p>}

      {communities.map((c) => (
        <div key={c.id} className="dashboard-card">
          <strong>{c.title}</strong>

          <button
            style={{ background: "red", marginTop: 10 }}
            onClick={() => deleteCommunity(c.id)}
          >
            Eliminar comunidad
          </button>
        </div>
      ))}
    </main>
  );
}
