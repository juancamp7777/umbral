"use client";

import Link from "next/link";
import { useLang } from "./context/LanguageContext";

export default function HomePage() {
  const { t } = useLang();

  return (
    <main className="landing">

      {/* HERO */}
      <section className="hero">
        <h1>{t.heroTitle}</h1>
        <p className="hero-text">{t.heroSubtitle}</p>

        <div className="hero-actions">
          <Link href="/explore" className="button-primary">
            {t.heroCTA}
          </Link>
        </div>
      </section>

      {/* VALORES */}
      <section className="values">
        <div className="grid-3">
          <div className="value">
            <h3>Comunidades reales</h3>
            <p>
              Personas que saben de lo que hablan. Sin gurús falsos ni humo.
            </p>
          </div>

          <div className="value">
            <h3>Conversaciones profundas</h3>
            <p>
              Aquí no se viene a scrollear. Se viene a pensar, escribir y crecer.
            </p>
          </div>

          <div className="value">
            <h3>Acceso con intención</h3>
            <p>
              El conocimiento valioso se cuida. Por eso algunas comunidades son premium.
            </p>
          </div>
        </div>
      </section>

      {/* CIERRE */}
      <section className="closing">
        <h2>Umbral no es una red social</h2>
        <p>
          Es un espacio para quienes se toman el aprendizaje en serio.
          Si eso resuena contigo, estás en el lugar correcto.
        </p>

        <Link href="/explore" className="button-primary">
          Explorar comunidades
        </Link>
      </section>

    </main>
  );
}
