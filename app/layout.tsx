import "./globals.css";
import type { Metadata } from "next";
import { AuthProvider } from "./context/AuthContext";
import { WalletProvider } from "./context/WalletContext";
import { LanguageProvider } from "./context/LanguageContext";
import "@livekit/components-styles"; // Estilos base de LiveKit
import "@livekit/components-styles/prefabs"; // ✅ ESTE ES VITAL para que el botón de "Chat" y "Mic" se vean pro

// 🏛️ CROMO GLOBAL (ticker, header fantasma, overlays) — se auto-oculta en la portada "/"
import SiteChrome from "./components/SiteChrome";
import UbrlChat from "./components/UbrlChat";
import MainContainer from "./components/MainContainer";
import { TenantProvider } from "./context/TenantContext";
import { getTenant, MASTER_TENANT_ID } from "./lib/tenant";
import { tenantThemeCss } from "./lib/theme";
import Script from "next/script"; // 🛰️ SISTEMA DE SOPORTE DE SCRIPTS
import { visitLang, visitPath } from "./lib/visit-lang";
import { LANG_CODES, type Lang } from "./lib/lang";
import { tL } from "./lib/languages";
import { pageMeta } from "./lib/page-meta";
import { MASTER_URL, siteOrigin } from "./lib/site";
import { jsonLdScript, umbralGraph } from "./lib/structured-data";

const SESSION_HINT_SCRIPT =
  'try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i)||"";if(k.indexOf("sb-")===0&&k.slice(-11)==="-auth-token"){document.documentElement.setAttribute("data-session","1");break}}}catch(e){}';

const OG_LOCALE: Record<Lang, string> = { es: "es_CO", en: "en_US", pt: "pt_BR", de: "de_DE", ru: "ru_RU", fr: "fr_FR" };
const MASTER_ICONS: Metadata["icons"] = {
  icon: "/favicon.ico",
  shortcut: "/favicon.ico",
  apple: "/apple-touch-icon.png",
};

/**
 * Dirección canónica de la página y sus versiones por idioma (?lang=xx). El sitio cambia de
 * idioma en la misma dirección: así los buscadores saben que existen y las leen todas.
 */
function languageAlternates(origin: string, path: string, lang: Lang, fromUrl: boolean): Metadata["alternates"] {
  const url = `${origin}${path}`;
  const withLang = (l: Lang) => `${url}?lang=${l}`;
  return {
    canonical: fromUrl ? withLang(lang) : url,
    languages: { ...Object.fromEntries(LANG_CODES.map((l) => [l, withLang(l)])), "x-default": url },
  };
}

/**
 * Título, descripción y vista previa en el idioma de la visita, con la dirección propia de cada
 * página. En el dominio de una marca blanca no aparece "Umbral".
 */
export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getTenant();
  const { lang, fromUrl } = await visitLang();
  const path = await visitPath();
  const origin = await siteOrigin();
  const alternates = languageAlternates(origin, path, lang, fromUrl);

  if (tenant.id === MASTER_TENANT_ID) {
    const page = pageMeta(path, lang);
    const brandTitle = tL(lang, "Umbral — Crea y monetiza tu comunidad online gratis", "Umbral — Build and monetize your online community for free");
    const description =
      page.description ||
      tL(
        lang,
        "Crea tu comunidad online gratis: clases en vivo con traducción a 13 idiomas, cursos grabados, recursos y misiones. Vende por PayPal; Umbral solo cobra una comisión cuando vendes.",
        "Create your online community for free: live classes translated into 13 languages, recorded courses, resources and missions. Sell through PayPal; Umbral only takes a fee when you sell.",
      );
    const title = page.title ? `${page.title} | Umbral` : brandTitle;
    return {
      metadataBase: new URL(MASTER_URL),
      title: { default: title, template: "%s | Umbral" },
      description,
      applicationName: "Umbral",
      keywords: [
        "umbral",
        "umbral network",
        tL(lang, "crear comunidad online", "create online community"),
        tL(lang, "plataforma de comunidades", "community platform"),
        tL(lang, "alternativa a Skool", "Skool alternative"),
        tL(lang, "clases en vivo con traducción", "live classes with translation"),
        tL(lang, "vender cursos online", "sell online courses"),
        "marketpredator",
        tL(lang, "marca blanca", "white label"),
      ],
      authors: [{ name: "Juan Sebastián Campos Malaver" }],
      creator: "Nexus Flow",
      publisher: "Nexus Flow",
      robots: {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, "max-video-preview": -1, "max-image-preview": "large", "max-snippet": -1 },
      },
      openGraph: {
        type: "website",
        locale: OG_LOCALE[lang],
        url: alternates?.canonical as string,
        siteName: "Umbral",
        title,
        description,
        images: [{ url: "/og-image.png", width: 1200, height: 630, alt: brandTitle }],
      },
      twitter: { card: "summary_large_image", title, description, images: ["/og-image.png"] },
      icons: MASTER_ICONS,
      alternates,
    };
  }

  const desc = tenant.tagline || `${tenant.name}: comunidades, clases y recursos.`;
  const icon = tenant.logo_url || undefined;
  return {
    metadataBase: new URL(origin),
    title: { default: tenant.name, template: `%s | ${tenant.name}` },
    description: desc,
    applicationName: tenant.name,
    authors: [{ name: tenant.name }],
    creator: tenant.name,
    publisher: tenant.name,
    robots: { index: true, follow: true },
    openGraph: { type: "website", siteName: tenant.name, title: tenant.name, description: desc, url: alternates?.canonical as string, images: icon ? [{ url: icon }] : undefined },
    twitter: { card: icon ? "summary" : "summary_large_image", title: tenant.name, description: desc, images: icon ? [icon] : undefined },
    icons: icon ? { icon, shortcut: icon, apple: icon } : MASTER_ICONS,
    alternates,
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 🏷️ WHITE-LABEL: con WHITE_LABEL=false esto devuelve el tenant maestro al instante.
  const tenant = await getTenant();
  const themeCss = tenantThemeCss(tenant); // "" para el maestro → usa defaults de globals.css
  const { lang, fromUrl } = await visitLang();
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        {/* 🔑 ¿Hay una sesión guardada en este navegador? Marca <html data-session="1"> antes de
            pintar, para que las páginas que se dibujan en el servidor no muestren a quien ya
            entró lo que ve un visitante (ver "session-hint" en globals.css). */}
        <script dangerouslySetInnerHTML={{ __html: SESSION_HINT_SCRIPT }} />
        {/* ✍️ Tipografía (Archivo para texto, Bricolage Grotesque para títulos) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,700;1,800;1,900&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&display=swap"
          rel="stylesheet"
        />
        {/* 🧩 Qué es Umbral, para buscadores e IA (schema.org). Solo en el dominio de Umbral. */}
        {tenant.id === MASTER_TENANT_ID ? jsonLdScript(umbralGraph(lang)) : null}
        {/* 🎨 WHITE-LABEL: paleta del tenant (vacío para el maestro) */}
        {themeCss ? <style dangerouslySetInnerHTML={{ __html: themeCss }} /> : null}
        {/* 🛰️ CARGA DEL NÚCLEO PADDLE (VITAL PARA EL OVERLAY) */}
        <Script
          src="https://cdn.paddle.com/paddle/v2/paddle.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className="antialiased bg-[#050505] text-white">
        <TenantProvider tenant={tenant}>
        <LanguageProvider initialLang={lang} fromUrl={fromUrl}>
          <AuthProvider>
            {/* ⚡ Una sola billetera de energía para toda la plataforma (se actualiza en vivo) */}
            <WalletProvider>
              {/* 🏛️ CROMO GLOBAL — ticker + header + overlays. Se auto-oculta en la portada "/". */}
              <SiteChrome />

              {/* 5. CONTENIDO PRINCIPAL (sin pt-8 en la portada para que el núcleo ocupe todo) */}
              <MainContainer>{children}</MainContainer>

              {/* 💬 UBRL: chat de ayuda de Umbral (en una comunidad, lo reemplaza el de la comunidad) */}
              <UbrlChat />
            </WalletProvider>
          </AuthProvider>
        </LanguageProvider>
        </TenantProvider>
      </body>
    </html>
  );
}
