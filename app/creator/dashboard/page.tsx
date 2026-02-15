"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function CreatorDashboard() {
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
        .select("*")
        .eq("creator_id", user.id);

      setCommunities(data || []);
    }

    loadCommunities();
  }, [user]);

  return (
    <main className="admin-page">
      <h1>Dashboard Creator</h1>

      <h2>Mis Comunidades</h2>

      {communities.map((c) => (
        <div key={c.id} className="dashboard-card">
          <strong>{c.title}</strong>
        </div>
      ))}
    </main>
  );
}
