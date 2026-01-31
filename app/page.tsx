"use client";

import Link from "next/link";
import { useLang } from "./context/LanguageContext";

export default function HomePage() {
  const { t } = useLang();

  return (
    <main className="landing">
      <section className="landing-hero">
        <h1>{t.heroTitle}</h1>
        <p>{t.heroSubtitle}</p>

        <div className="landing-actions">
          <Link href="/explore" className="button-primary">
            {t.explore}
          </Link>
        </div>
      </section>
    </main>
  );
}
