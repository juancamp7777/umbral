"use client";

import Link from "next/link";
import { useLang } from "./context/LanguageContext";

export default function HomePage() {
  const { t } = useLang();

  return (
    <main className="landing">
      {/* HERO */}
      <section className="landing-hero">
        <h1>{t.heroTitle}</h1>
        <p>{t.heroSubtitle}</p>

        <div className="landing-actions">
          <Link href="/explore" className="button-primary">
            {t.heroCTA}
          </Link>
        </div>
      </section>

      {/* VALORES */}
      <section className="values">
        <div className="grid-3">
          <div className="value">
            <h3>{t.valueRealTitle}</h3>
            <p>{t.valueRealDesc}</p>
          </div>

          <div className="value">
            <h3>{t.valueDeepTitle}</h3>
            <p>{t.valueDeepDesc}</p>
          </div>

          <div className="value">
            <h3>{t.valueIntentTitle}</h3>
            <p>{t.valueIntentDesc}</p>
          </div>
        </div>
      </section>

      {/* BLOQUE EDITORIAL */}
      <section className="closing">
        <h2>{t.editorialTitle}</h2>
        <p>{t.editorialDesc}</p>

        <Link href="/explore" className="button-primary">
          {t.heroCTA}
        </Link>
      </section>
    </main>
  );
}
