export default function HomePage() {
  return (
    <main>
      {/* HERO */}
      <section className="hero">
        <div className="container">
          <h1>
            Comunidades donde el conocimiento <br />
            <span>sí importa</span>
          </h1>

          <p className="hero-text">
            Umbral es un espacio para aprender, enseñar y crecer en comunidad.
            Sin ruido. Sin promesas falsas. Con personas reales.
          </p>

          <div className="hero-actions">
            <a href="/explore" className="button-primary">
              Explorar comunidades
            </a>
            <a href="/register" className="button-secondary">
              Crear cuenta
            </a>
          </div>
        </div>
      </section>

      {/* VALORES */}
      <section className="values">
        <div className="container grid-3">
          <div className="value">
            <h3>Aprende con propósito</h3>
            <p>
              No cursos vacíos. Personas compartiendo conocimiento que usan y
              viven.
            </p>
          </div>

          <div className="value">
            <h3>Crece en comunidad</h3>
            <p>
              Aquí no sigues algoritmos. Conectas con personas afines a ti.
            </p>
          </div>

          <div className="value">
            <h3>Un ecosistema justo</h3>
            <p>
              Si los creadores crecen, Umbral crece con ellos. Nada más.
            </p>
          </div>
        </div>
      </section>

      {/* CIERRE */}
      <section className="closing">
        <div className="container">
          <h2>Entrar a Umbral es cruzar un límite</h2>
          <p>
            Solo personas reales. Conversaciones reales. Conocimiento que
            importa.
          </p>

          <a href="/explore" className="button-primary">
            Empezar ahora
          </a>
        </div>
      </section>
    </main>
  );
}

