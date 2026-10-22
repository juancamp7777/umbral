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

const MASTER_METADATA: Metadata = {
  metadataBase: new URL("https://umbral.network"),
  title: {
    default: "Umbral — Infraestructura descentralizada para arquitectos digitales",
    template: "%s | Umbral",
  },
  description:
    "Umbral es la red descentralizada donde los creadores monetizan conocimiento sin ruido. Bóveda cifrada AES-256, MarketPredator IA, protocolo de energía líquida. Elimina el ruido de las redes tradicionales.",
  keywords: [
    "umbral",
    "umbral network",
    "plataforma creadores",
    "comunidades descentralizadas",
    "alternativa skool",
    "alternativa discord",
    "bóveda cifrada",
    "monetización creadores",
    "protocolo energía líquida",
    "marketpredator",
  ],
  authors: [{ name: "Umbral" }],
  creator: "Umbral",
  publisher: "Umbral",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "es_CO",
    url: "https://umbral.network",
    siteName: "Umbral",
    title: "Umbral — Infraestructura descentralizada para arquitectos digitales",
    description:
      "La red descentralizada donde los creadores monetizan conocimiento sin ruido. Bóveda cifrada, IA de prospección, protocolo de energía líquida.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Umbral — Red descentralizada para creadores",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Umbral — Infraestructura descentralizada para arquitectos digitales",
    description:
      "La red descentralizada donde los creadores monetizan sin ruido. Bóveda cifrada, IA, protocolo de energía líquida.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  alternates: {
    canonical: "https://umbral.network",
  },
};

/** Título, ícono y vista previa por marca: en el dominio de una marca blanca no aparece "Umbral". */
export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getTenant();
  if (tenant.id === MASTER_TENANT_ID) return MASTER_METADATA;
  const desc = tenant.tagline || `${tenant.name}: comunidades, clases y recursos.`;
  const icon = tenant.logo_url || undefined;
  return {
    title: { default: tenant.name, template: `%s | ${tenant.name}` },
    description: desc,
    applicationName: tenant.name,
    authors: [{ name: tenant.name }],
    creator: tenant.name,
    publisher: tenant.name,
    robots: { index: true, follow: true },
    openGraph: { type: "website", siteName: tenant.name, title: tenant.name, description: desc, images: icon ? [{ url: icon }] : undefined },
    twitter: { card: icon ? "summary" : "summary_large_image", title: tenant.name, description: desc, images: icon ? [icon] : undefined },
    icons: icon ? { icon, shortcut: icon, apple: icon } : MASTER_METADATA.icons,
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
  return (
    <html lang="es">
      <head>
        {/* ✍️ Tipografía (Archivo para texto, Bricolage Grotesque para títulos) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:ital,wght@0,400;0,500;0,600;0,700;0,800;0,900;1,700;1,800;1,900&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&display=swap"
          rel="stylesheet"
        />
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
        <LanguageProvider>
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
