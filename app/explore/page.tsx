"use client";

import Link from "next/link";
import { communities } from "../data/communities";
import { useAuth } from "../context/AuthContext";

export default function ExplorePage() {
  const { isMember } = useAuth();

  return (
    <main className="explore-page">
      {/* HERO */}
      <section className="explore-hero">
        <h1>Explora comunidades</h1>
        <p>
          Espacios creados por personas reales.  
          Aprende, comparte y crece en comunidad.
        </p>
      </section>

      {/* GRID */}
      <section className="explore-grid">
        {communities.map((community) => {
          const locked = community.isPremium && !isMember;

          return (
            <article key={community.id} className="community-card">
              <header className="community-card-header">
                <h3>{community.title}</h3>
                {community.isPremium && (
                  <span className="badge">Premium</span>
                )}
              </header>

              <p className="community-description">
                {community.description}
              </p>

              <div className="community-meta">
                <span>{community.members} miembros</span>
                <span>• {community.category}</span>
              </div>

              <div className="community-actions">
                {!locked ? (
                  <Link
                    href={`/community/${community.slug}`}
                    className="button-primary"
                  >
                    Entrar a la comunidad
                  </Link>
                ) : (
                  <>
                    <Link
                      href={`/community/${community.slug}`}
                      className="button-secondary"
                    >
                      Ver vista previa
                    </Link>

                    <Link
                      href="/membership"
                      className="button-lock"
                    >
                      Activar membresía
                    </Link>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

