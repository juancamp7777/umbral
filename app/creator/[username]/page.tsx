"use client";

import Link from "next/link";

export default function CreatorProfilePage() {
  return (
    <main className="creator-profile">
      <section className="creator-header">
        <div className="creator-avatar">JG</div>

        <div>
          <h1>Juan García</h1>
          <p className="creator-bio">
            Diseñador y educador. Creo espacios donde aprender sin ruido y con
            propósito.
          </p>
        </div>
      </section>

      <section className="creator-stats">
        <div>
          <strong>3</strong>
          <span>Comunidades</span>
        </div>
        <div>
          <strong>248</strong>
          <span>Miembros</span>
        </div>
        <div>
          <strong>120</strong>
          <span>Publicaciones</span>
        </div>
      </section>

      <section className="creator-communities">
        <h2>Comunidades creadas</h2>

        <div className="explore-grid">
          <Link href="/community/diseno-creatividad" className="community-card">
            <h3>Diseño y creatividad</h3>
            <p>Aprende diseño desde la práctica y el criterio.</p>
            <span>128 miembros</span>
          </Link>

          <Link href="/community/negocios-digitales" className="community-card">
            <h3>Negocios digitales</h3>
            <p>Construye ingresos con conocimiento real.</p>
            <span>94 miembros</span>
          </Link>
        </div>
      </section>

      <section className="creator-cta">
        <Link href="/membership" className="primary-action">
          Acceder a comunidades
        </Link>
      </section>
    </main>
  );
}
