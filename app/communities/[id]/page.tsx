"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { communities } from "../../data/communities";
import { useAuth } from "../../context/AuthContext";

type CommunityPost = {
  id: string;
  title: string;
  preview: string;
  author: string;
  time: string;
};


export default function CommunityPage() {
  const params = useParams();
  const { isMember } = useAuth();

  const community = communities.find(
    (c) => c.id === params.id
  );

  if (!community) {
    return (
      <main style={{ padding: "120px 24px", textAlign: "center" }}>
        <h2>Comunidad no encontrada</h2>
      </main>
    );
  }

  const locked = community.isPremium && !isMember;
const posts: CommunityPost[] = [];





  return (
    <main className="community-page">
      {/* HERO */}
      <section className="community-hero">
        <span className="community-category">{community.category}</span>

        <h1>{community.title}</h1>

        <p className="community-description">
          {community.description}
        </p>

        <div className="community-hero-meta">
          <span>{community.members} miembros</span>
          {community.isPremium && <span className="badge">Miembros</span>}
        </div>
      </section>

      {/* CONTENT */}
      <section className="community-content">
        {!locked ? (
          <div className="community-posts">
            <h3>Conversaciones recientes</h3>

            {posts.length === 0 && (
              <p className="muted">
                Aún no hay publicaciones en esta comunidad.
              </p>
            )}

            {posts.map((post) => (
              <article key={post.id} className="post-card">
                <h4>{post.title}</h4>
                <p>{post.preview}</p>
                <span className="post-meta">
                  {post.author} · {post.time}
                </span>
              </article>
            ))}
          </div>
        ) : (
          <div className="community-locked">
            <h3>Contenido exclusivo para miembros</h3>

            <ul>
              <li>Conversaciones profundas y sin ruido</li>
              <li>Recursos compartidos por la comunidad</li>
              <li>Participación activa con personas reales</li>
            </ul>

            <Link href="/membership" className="button-primary">
              Activar membresía
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
