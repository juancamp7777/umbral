"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorDashboard() {
  const { user, isCreator, isLoading } = useAuth();

  const [communities, setCommunities] = useState<any[]>([]);
  const [balance, setBalance] = useState<any>(null);

  useEffect(() => {
    if (!isLoading && !isCreator) {
      window.location.href = "/";
    }
  }, [isLoading, isCreator]);

  useEffect(() => {
    if (!user) return;

    async function loadData() {
      const { data: comms } = await supabase
        .from("communities")
        .select("*")
        .eq("creator_id", user.id);

      setCommunities(comms || []);

      const { data: bal } = await supabase
        .from("creator_balances")
        .select("*")
        .eq("creator_id", user.id)
        .single();

      setBalance(bal);
    }

    loadData();
  }, [user]);

  async function deleteCommunity(id: string) {
    await fetch("/api/community/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ communityId: id }),
    });

    location.reload();
  }

  if (isLoading) return <p>Cargando sesión...</p>;

  return (
    <main className="admin-page">
      <h1>Dashboard Creador</h1>

      {balance && (
        <div className="dashboard-card">
          <h3>Balance</h3>
          <strong>${balance.available_balance}</strong>
        </div>
      )}

      <h2>Mis Comunidades</h2>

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
