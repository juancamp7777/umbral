"use client";

import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function CreatorDashboard() {
  const { user, role, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  const [communities, setCommunities] = useState<any[]>([]);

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
        .select("*")
        .eq("creator_id", user.id);

      setCommunities(data || []);
    }

    loadCommunities();
  }, [user]);

  async function deleteCommunity(id: string) {
    await fetch("/api/community/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ communityId: id }),
    });

    setCommunities((prev) => prev.filter((c) => c.id !== id));
  }

  if (isLoading) return <p>Cargando...</p>;
  if (!isAuthenticated) return null;

  return (
    <main className="admin-page">
      <h1>Dashboard Creador</h1>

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
