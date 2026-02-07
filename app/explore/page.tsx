"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";

export default function ExplorePage() {

  const [communities, setCommunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCommunities();
  }, []);

  async function loadCommunities() {

    const { data } = await supabase
      .from("communities")
      .select("*")
      .order("created_at", { ascending: false });

    setCommunities(data || []);
    setLoading(false);
  }

  return (
    <main className="explore-page">

      <section className="explore-hero">
        <h1>Comunidades</h1>
        <p>Explora espacios donde el conocimiento se comparte.</p>
      </section>

      {loading && <p>Cargando comunidades…</p>}

      <section className="explore-grid">

        {communities.map((community) => (

          <div key={community.id} className="community-card">

            <div className="community-card-header">
              <h3>{community.title}</h3>

              {community.is_premium && (
                <span className="badge">Premium</span>
              )}
            </div>

            <p className="community-description">
              {community.description}
            </p>

            <div className="community-actions">

              <Link
                href={`/community/${community.slug}`}
                className="button-primary"
              >
                Entrar
              </Link>

            </div>

          </div>

        ))}

      </section>

    </main>
  );
}
