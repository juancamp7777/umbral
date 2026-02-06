"use client";

import { communities } from "../data/communities";
import Link from "next/link";
import { useLang } from "../context/LanguageContext";

export default function ExplorePage() {
  const { t } = useLang();

  return (
    <main className="explore-page">
      <section className="explore-hero">
        <h1>{t.exploreTitle}</h1>
        <p>{t.exploreSubtitle}</p>
      </section>

      <section className="explore-grid">
        {communities.map((c) => (
          <Link
            key={c.slug}

            href={`/community/${c.slug}`}
            className="community-card"
          >
            <span className="community-category">{c.category}</span>
            <h3>{c.title}</h3>
            <p>{c.description}</p>
          </Link>
        ))}
      </section>
    </main>
  );
}
