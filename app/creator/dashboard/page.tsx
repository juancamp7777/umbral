"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorDashboard() {
  const { user } = useAuth();

  const [stats, setStats] = useState<any>(null);
  const [balance, setBalance] = useState<any>(null);
  const [communities, setCommunities] = useState<any[]>([]);

  // 🔥 BORRAR COMUNIDAD
  async function deleteCommunity(id: string) {
    await fetch("/api/community/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ communityId: id }),
    });

    location.reload();
  }

  // 🔥 Cargar comunidades del creador
  useEffect(() => {
    async function loadCommunities() {
      if (!user) return;

      const { data } = await supabase
        .from("communities")
        .select("*")
        .eq("creator_id", user.id);

      setCommunities(data || []);
    }

    loadCommunities();
  }, [user]);

  // 🔥 Cargar balance
  useEffect(() => {
    async function loadBalance() {
      if (!user) return;

      const { data } = await supabase
        .from("creator_balances")
        .select("*")
        .eq("creator_id", user.id)
        .single();

      setBalance(data);
    }

    loadBalance();
  }, [user]);

  // 🔥 Cargar stats
  useEffect(() => {
    if (!user) return;

    async function loadStats() {
      const res = await fetch("/api/dashboard/creator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorId: user.id,
        }),
      });

      const data = await res.json();
      setStats(data);
    }

    loadStats();
  }, [user]);

  if (!stats) return <p>Cargando analytics...</p>;

  return (
    <main className="admin-page">
      <h1>Dashboard del Creador</h1>

      {/* ===== BALANCES ===== */}
      <div className="dashboard-grid">
        {balance && (
          <>
            <div className="dashboard-card">
              <h3>Balance Disponible</h3>
              <strong>${balance.available_balance}</strong>
            </div>

            <div className="dashboard-card">
              <h3>Total Ganado</h3>
              <strong>${balance.total_earned}</strong>
            </div>
          </>
        )}

        <div className="dashboard-card">
          <h3>Ingresos Totales</h3>
          <strong>${stats.totalRevenue}</strong>
        </div>

        <div className="dashboard-card">
          <h3>Ingresos Membresías</h3>
          <strong>${stats.membershipRevenue}</strong>
        </div>

        <div className="dashboard-card">
          <h3>Ingresos Productos</h3>
          <strong>${stats.productRevenue}</strong>
        </div>

        <div className="dashboard-card">
          <h3>Miembros Activos</h3>
          <strong>{stats.activeMembers}</strong>
        </div>

        <div className="dashboard-card">
          <h3>Ventas Productos</h3>
          <strong>{stats.totalSales}</strong>
        </div>
      </div>

      {/* ===== MIS COMUNIDADES ===== */}
      <h2 style={{ marginTop: 40 }}>Mis Comunidades</h2>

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
