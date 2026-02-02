"use client";

import Link from "next/link";
import { useLang } from "./context/LanguageContext";

export default function HomePage() {
  const { t } = useLang();

  return (
    <main className="landing">
      <section className="landing-hero">
        <h1>{t.heroTitle}</h1>

        {/* ⬇️ SEPARACIÓN CLARA DEL SUBTÍTULO */}
        <p className="landing-subtitle">
          {t.heroSubtitle}
        </p>

        {/* ⬇️ ESPACIO EXTRA ANTES DEL BOTÓN */}
        <div className="landing-actions">
          <Link href="/explore" className="button-primary">
            {t.heroCTA}
          </Link>
        </div>
      </section>

      {/* ================= INFO SECTION ================= */}
      <section className="landing-info">
        <div className="info-block">
          <h3>{t.realCommunitiesTitle}</h3>
          <p>{t.realCommunitiesDesc}</p>

          <h3>{t.deepConversationsTitle}</h3>
          <p>{t.deepConversationsDesc}</p>

          <h3>{t.intentionalAccessTitle}</h3>
          <p>{t.intentionalAccessDesc}</p>
        </div>

        <div className="info-highlight">
          <h2>{t.notSocialTitle}</h2>
          <p>{t.notSocialDesc}</p>

          <Link href="/explore" className="button-primary">
            {t.explore}
          </Link>
        </div>
      </section>
    </main>
  );
}


