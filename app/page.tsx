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
            {t.heroCTA}
          </Link>
        </div>
      </section>

      {/* CONTENIDO ADICIONAL (NO TOCAR DISEÑO) */}
      <section className="landing-values">
        <div>
          <h3>Comunidades reales</h3>
          <p>
            Personas que saben de lo que hablan. Sin gurús falsos ni humo.
          </p>
        </div>

        <div>
          <h3>Conversaciones profundas</h3>
          <p>
            Aquí no se viene a scrollear. Se viene a pensar, escribir y crecer.
          </p>
        </div>

        <div>
          <h3>Acceso con intención</h3>
          <p>
            El conocimiento valioso se cuida. Por eso algunas comunidades son
            premium.
          </p>
        </div>
      </section>
    </main>
  );
}

