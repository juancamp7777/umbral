"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "./context/AuthContext";
import FilamentCore from "./components/FilamentCore";

/**
 * Portada de Umbral — nueva skin (núcleo de filamentos de hero).
 * Mantiene el comportamiento clave: si ya hay sesión, redirige a /home.
 * No borra ninguna herramienta; es la puerta de entrada pública que lleva
 * a /register y /login.
 */
export default function Landing() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated) router.replace("/home");
  }, [isLoading, isAuthenticated, router]);

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Hanken+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
      />
      <style>{`
        .ul{--bg:#08060f;--bg2:#0d0a1a;--bg3:#141021;--line:rgba(228,222,255,.10);--line2:rgba(228,222,255,.18);
          --fg:#f6f4ff;--muted:#9d96ba;--muted2:#615a7e;--violet:#ab7bff;--violet-hi:#c9a6ff;--violet-dim:rgba(171,123,255,.15);
          --green:#4fe3a1;--green-hi:#86f2c4;--green-dim:rgba(79,227,161,.14);
          --fd:"Bricolage Grotesque","Hanken Grotesk",system-ui,sans-serif;--fb:"Hanken Grotesk",system-ui,sans-serif;--fm:"JetBrains Mono",ui-monospace,monospace;
          position:relative;background:var(--bg);color:var(--fg);font-family:var(--fb);min-height:100vh;overflow-x:hidden}
        .ul *{box-sizing:border-box}
        .ul h1,.ul h2,.ul h3{font-family:var(--fd);font-weight:800;letter-spacing:-.025em;margin:0;text-wrap:balance}
        .ul p{margin:0}
        .ul a{color:inherit;text-decoration:none}
        .ul .mono{font-family:var(--fm);font-weight:500;letter-spacing:.2em;text-transform:uppercase;font-size:.7rem}
        .ul .wrap{width:100%;max-width:1220px;margin-inline:auto;padding-left:max(22px,env(safe-area-inset-left,0px));padding-right:max(22px,env(safe-area-inset-right,0px))}
        .ul-amb{position:fixed;inset:0;z-index:0;pointer-events:none;
          background:radial-gradient(60% 55% at 12% 6%,rgba(171,123,255,.16),transparent 60%),radial-gradient(58% 50% at 88% 94%,rgba(79,227,161,.12),transparent 60%)}
        .ul-haze{position:fixed;inset:-20%;z-index:0;pointer-events:none;filter:blur(64px);opacity:.9}
        .ul-haze::before,.ul-haze::after{content:"";position:absolute;width:60vw;height:60vw;border-radius:50%}
        .ul-haze::before{background:radial-gradient(circle,rgba(171,123,255,.18),transparent 66%);left:2%;top:0;animation:uld1 24s ease-in-out infinite}
        .ul-haze::after{background:radial-gradient(circle,rgba(79,227,161,.13),transparent 66%);right:2%;bottom:0;animation:uld2 31s ease-in-out infinite}
        @keyframes uld1{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(28vw,22vh) scale(1.3)}}
        @keyframes uld2{0%,100%{transform:translate(0,0) scale(1.1)}50%{transform:translate(-24vw,-16vh) scale(.85)}}
        .ul-nav{position:sticky;top:0;z-index:20;background:rgba(8,6,15,.72);backdrop-filter:blur(16px);border-bottom:1px solid var(--line)}
        .ul-nav .in{display:flex;align-items:center;justify-content:space-between;padding-block:15px;gap:16px}
        .ul-brand{display:flex;align-items:center;gap:11px;font-family:var(--fd);font-weight:600;font-size:1.25rem}
        .ul-tile{width:34px;height:34px;flex:none;border-radius:10px;background:linear-gradient(150deg,var(--violet-hi),var(--green));display:grid;place-items:center;font-family:var(--fd);font-weight:800;font-size:1.15rem;color:#fff;box-shadow:0 6px 20px rgba(171,123,255,.4)}
        .ul-nlinks{display:flex;gap:28px;align-items:center}
        .ul-nlinks a{font-family:var(--fm);font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);transition:color .2s}
        .ul-nlinks a:hover{color:var(--fg)}
        .ul-btn{display:inline-flex;align-items:center;gap:.5em;font-family:var(--fm);font-size:.72rem;letter-spacing:.1em;text-transform:uppercase;font-weight:600;padding:12px 20px;border:1px solid var(--line2);cursor:pointer;transition:.22s}
        .ul-btn-solid{background:var(--green);color:#06130d;border-color:var(--green)}
        .ul-btn-solid:hover{background:var(--green-hi);box-shadow:0 0 34px var(--green-dim)}
        .ul-btn-ghost{background:transparent;color:var(--fg)}
        .ul-btn-ghost:hover{border-color:var(--violet);color:var(--violet)}
        .ul-hero{position:relative;isolation:isolate;min-height:clamp(560px,90vh,980px);display:flex;align-items:center;padding-block:clamp(36px,7vh,80px) clamp(44px,8vh,100px);overflow:hidden}
        .ul-core{position:absolute;inset:0;z-index:0}
        .ul-fade{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(90deg,var(--bg) 1%,rgba(8,6,15,.66) 34%,rgba(8,6,15,.1) 62%,transparent 82%),linear-gradient(0deg,var(--bg),transparent 34%)}
        .ul-hero .wrap{position:relative;z-index:3}
        .ul-ey{color:var(--violet);display:flex;align-items:center;gap:13px}
        .ul-ey::before{content:"";width:40px;height:1px;background:linear-gradient(90deg,var(--violet),var(--green))}
        .ul-hero h1{font-size:clamp(2.7rem,8vw,6.3rem);line-height:.92;margin-top:24px;max-width:15ch}
        .ul-hero h1 em{font-style:normal;color:var(--violet);text-shadow:0 0 46px var(--violet-dim)}
        .ul-sub{margin-top:28px;max-width:52ch;font-size:clamp(1.04rem,1.8vw,1.28rem);color:#ddd9f2;line-height:1.55}
        .ul-cta{display:flex;flex-wrap:wrap;gap:14px;margin-top:38px}
        .ul-trust{display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:40px;color:var(--muted)}
        .ul-trust span{display:flex;align-items:center;gap:8px}
        .ul-trust span::before{content:"";width:5px;height:5px;background:var(--green);transform:rotate(45deg)}
        .ul-band{position:relative;z-index:3;border-top:1px solid var(--line);padding-block:clamp(56px,9vw,116px)}
        .ul-lead{display:flex;flex-direction:column;gap:14px;margin-bottom:48px;max-width:62ch}
        .ul-lead b.k{font-family:var(--fm);font-size:.72rem;letter-spacing:.2em;color:var(--violet);font-weight:500}
        .ul-lead h2{font-size:clamp(1.9rem,4.6vw,3.2rem);line-height:1.02}
        .ul-lead p{color:var(--muted);font-size:1.08rem}
        .ul-vs{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--line);background:var(--bg2)}
        .ul-vs>div{padding:clamp(22px,3.2vw,40px)}
        .ul-vs .h{font-family:var(--fm);font-size:.72rem;letter-spacing:.2em;text-transform:uppercase;margin-bottom:22px}
        .ul-vs .noise{border-right:1px solid var(--line)}.ul-vs .noise .h{color:var(--muted2)}
        .ul-vs .umb{background:linear-gradient(180deg,rgba(171,123,255,.07),transparent 60%)}.ul-vs .umb .h{color:var(--violet)}
        .ul-vs ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:16px}
        .ul-vs li{display:flex;gap:12px;align-items:flex-start;font-size:1.02rem;min-width:0}
        .ul-vs li::before{font-family:var(--fm);font-size:.9rem;flex:none}
        .ul-vs .noise li{color:var(--muted)}.ul-vs .noise li::before{content:"×";color:var(--muted2)}
        .ul-vs .umb li{color:var(--fg)}.ul-vs .umb li::before{content:"→";color:var(--green)}
        .ul-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:1px;background:var(--line);border:1px solid var(--line)}
        .ul-cell{position:relative;background:var(--bg2);padding:clamp(24px,3vw,40px);display:flex;flex-direction:column;gap:14px;min-width:0;overflow:hidden;transition:background .3s}
        .ul-cell::after{content:"";position:absolute;left:0;top:0;height:2px;width:0;background:linear-gradient(90deg,var(--violet),var(--green));transition:width .45s}
        .ul-cell:hover{background:var(--bg3)}.ul-cell:hover::after{width:100%}
        .ul-cell .tag{font-family:var(--fm);font-size:.66rem;letter-spacing:.18em;color:var(--violet);border:1px solid var(--line2);padding:5px 10px;align-self:flex-start}
        .ul-cell h3{font-size:1.5rem;line-height:1.08;font-weight:700}.ul-cell p{color:var(--muted);font-size:1rem}
        .ul-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}
        .ul-step{border-top:2px solid var(--violet);padding-top:22px;min-width:0}
        .ul-step:nth-child(2){border-top-color:var(--green)}
        .ul-step .n{font-family:var(--fm);font-size:.8rem;letter-spacing:.2em;color:var(--violet);margin-bottom:14px}
        .ul-step:nth-child(2) .n{color:var(--green)}
        .ul-step h3{font-size:1.35rem;margin-bottom:10px;font-weight:700}.ul-step p{color:var(--muted);font-size:1rem}
        .ul-close{position:relative;z-index:3;border-top:1px solid var(--line);text-align:center;padding-block:clamp(72px,11vw,150px);
          background:radial-gradient(900px 400px at 30% -10%,rgba(171,123,255,.16),transparent 62%),radial-gradient(820px 380px at 82% 112%,rgba(79,227,161,.12),transparent 62%),var(--bg)}
        .ul-close .ey{display:inline-flex;align-items:center;gap:11px;color:var(--violet)}
        .ul-close .ey::before,.ul-close .ey::after{content:"";width:28px;height:1px;background:var(--violet)}
        .ul-close h2{font-size:clamp(2.2rem,6vw,4.4rem);line-height:1;margin:22px auto 0;max-width:15ch;text-shadow:0 0 50px rgba(171,123,255,.26)}
        .ul-close p{color:var(--muted);margin:22px auto 34px;max-width:46ch;font-size:1.06rem}
        .ul-foot{position:relative;z-index:3;border-top:1px solid var(--line);padding-block:38px;color:var(--muted)}
        .ul-foot .in{display:flex;flex-wrap:wrap;gap:20px;justify-content:space-between;align-items:center}
        .ul-foot small{font-family:var(--fm);font-size:.64rem;letter-spacing:.08em;color:var(--muted2);width:100%}
        @media(max-width:780px){.ul-nlinks a:not(.ul-btn){display:none}}
        @media(max-width:680px){.ul-vs{grid-template-columns:1fr}.ul-vs .noise{border-right:none;border-bottom:1px solid var(--line)}.ul-steps{grid-template-columns:1fr;gap:0}.ul-step{border-top:1px solid var(--line);border-left:2px solid var(--violet);padding:20px 0 20px 22px}}
        @media(max-width:620px){.ul-grid{grid-template-columns:1fr}}
        @media(prefers-reduced-motion:reduce){.ul-haze::before,.ul-haze::after{animation:none}}
      `}</style>

      <div className="ul">
        <div className="ul-amb" aria-hidden="true" />
        <div className="ul-haze" aria-hidden="true" />

        <nav className="ul-nav">
          <div className="wrap in">
            <div className="ul-brand"><span className="ul-tile">U</span><span>Umbral</span></div>
            <div className="ul-nlinks">
              <a href="#manifiesto">Manifiesto</a>
              <a href="#protocolo">Protocolo</a>
              <Link
                href="/white-label"
                className="ul-btn"
                style={{ background: "linear-gradient(90deg,var(--violet),var(--green))", color: "#06130d", border: "none", boxShadow: "0 0 22px rgba(171,123,255,.5)", fontWeight: 800 }}
              >
                👑 Tu propio Umbral
              </Link>
              <Link href="/login" className="ul-btn ul-btn-ghost">Entrar</Link>
            </div>
          </div>
        </nav>

        <header className="ul-hero">
          <div className="ul-core"><FilamentCore /></div>
          <div className="ul-fade" aria-hidden="true" />
          <div className="wrap">
            <div className="mono ul-ey">Directiva de soberanía</div>
            <h1>Tu conocimiento no es contenido. Es&nbsp;<em>patrimonio.</em></h1>
            <p className="ul-sub">Umbral es la infraestructura donde los creadores monetizan sin ruido, sin algoritmos que los entierran y sin ceder su audiencia. No es otra comunidad: es la bolsa de valores del conocimiento.</p>
            <div className="ul-cta">
              <Link href="/register" className="ul-btn ul-btn-solid">Crear mi cuenta →</Link>
              <Link href="/login" className="ul-btn ul-btn-ghost">Entrar</Link>
            </div>
            <div className="mono ul-trust">
              <span>Cifrado AES-256</span><span>Pagos reales</span><span>Tu audiencia es tuya</span>
            </div>
          </div>
        </header>

        <section className="ul-band" id="manifiesto">
          <div className="wrap">
            <div className="ul-lead">
              <b className="k">// EL DIAGNÓSTICO</b>
              <h2>Las plataformas actuales son cementerios de atención.</h2>
              <p>Te hacen creer que construyes algo tuyo mientras alquilas tu audiencia, alimentas un algoritmo y cobras en likes. Umbral invierte las reglas.</p>
            </div>
            <div className="ul-vs">
              <div className="noise">
                <div className="h">Las plataformas actuales</div>
                <ul>
                  <li>Alquilas tu audiencia</li>
                  <li>El algoritmo decide quién te ve</li>
                  <li>Likes que no pagan la renta</li>
                  <li>Tus datos son el producto</li>
                  <li>Ruido infinito, cero soberanía</li>
                </ul>
              </div>
              <div className="umb">
                <div className="h">Umbral</div>
                <ul>
                  <li>Tu audiencia es tuya, sin intermediarios</li>
                  <li>Tú decides, sin algoritmo de por medio</li>
                  <li>Economía real con energía líquida</li>
                  <li>Bóveda cifrada: tus datos, blindados</li>
                  <li>Infraestructura que trabaja para ti</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="ul-band" id="protocolo">
          <div className="wrap">
            <div className="ul-lead">
              <b className="k">// EL PROTOCOLO</b>
              <h2>Infraestructura de grado-A, no otra red social.</h2>
              <p>Cuatro sistemas para que el valor que entregas se convierta en patrimonio real.</p>
            </div>
            <div className="ul-grid">
              <div className="ul-cell"><span className="tag">BÓVEDA</span><h3>Bóveda cifrada</h3><p>Tu contenido blindado con cifrado AES-256. Nadie entra sin tu llave.</p></div>
              <div className="ul-cell"><span className="tag">ECONOMÍA</span><h3>Monetización sin ruido</h3><p>Energía líquida y economía interna real. Cobras por valor, no por aplausos.</p></div>
              <div className="ul-cell"><span className="tag">INTELIGENCIA</span><h3>MarketPredator IA</h3><p>IA que prospecta, ordena y aconseja. Consciente de cada operador, trabaja por ti.</p></div>
              <div className="ul-cell"><span className="tag">SOBERANÍA</span><h3>Control total</h3><p>Tu audiencia, tus datos, tus reglas. Sin dueños que se queden con tu obra.</p></div>
            </div>
          </div>
        </section>

        <section className="ul-band">
          <div className="wrap">
            <div className="ul-lead"><b className="k">// CÓMO FUNCIONA</b><h2>De cero a soberano en tres pasos.</h2></div>
            <div className="ul-steps">
              <div className="ul-step"><div className="n">01</div><h3>Reclama tu umbral</h3><p>Crea tu espacio soberano en minutos. Sin permisos, sin esperar a nadie.</p></div>
              <div className="ul-step"><div className="n">02</div><h3>Blinda y publica</h3><p>Sube tu conocimiento a la bóveda. Cifrado de extremo a extremo por defecto.</p></div>
              <div className="ul-step"><div className="n">03</div><h3>Monetiza de verdad</h3><p>Activa la economía líquida y cobra por el valor real que entregas.</p></div>
            </div>
          </div>
        </section>

        <section className="ul-close">
          <div className="wrap">
            <div className="mono ey">SYSTEM: ACCESO</div>
            <h2>¿Aceptas la directiva de soberanía?</h2>
            <p>Sin ruido. Sin algoritmos. Sin dueños.<br />Convierte tu conocimiento en el patrimonio que heredas al futuro.</p>
            <Link href="/register" className="ul-btn ul-btn-solid">Crear mi cuenta →</Link>
          </div>
        </section>

        <footer className="ul-foot">
          <div className="wrap in">
            <div className="ul-brand" style={{ fontSize: "1rem" }}><span className="ul-tile" style={{ width: 26, height: 26, fontSize: ".95rem", borderRadius: 8 }}>U</span><span>Umbral</span></div>
            <small>© 2026 Umbral — Infraestructura soberana para arquitectos digitales · umbral.network</small>
          </div>
        </footer>
      </div>
    </>
  );
}
