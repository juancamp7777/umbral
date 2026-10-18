import "./globals.css";
import type { Metadata } from "next";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import "@livekit/components-styles"; // Estilos base de LiveKit
import "@livekit/components-styles/prefabs"; // ✅ ESTE ES VITAL para que el botón de "Chat" y "Mic" se vean pro

// 🏛️ CROMO GLOBAL (ticker, header fantasma, overlays) — se auto-oculta en la portada "/"
import SiteChrome from "./components/SiteChrome";
import MainContainer from "./components/MainContainer";
import { TenantProvider } from "./context/TenantContext";
import { getTenant } from "./lib/tenant";
import { tenantThemeCss } from "./lib/theme";
import Script from "next/script"; // 🛰️ SISTEMA DE SOPORTE DE SCRIPTS

export const metadata: Metadata = {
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
            {/* 🏛️ CROMO GLOBAL — ticker + header + overlays. Se auto-oculta en la portada "/". */}
            <SiteChrome />

            {/* 5. CONTENIDO PRINCIPAL (sin pt-8 en la portada para que el núcleo ocupe todo) */}
            <MainContainer>{children}</MainContainer>

            {/* 📜 NOTA: El Modal debe ser invocado aquí si quieres que no se mueva.
                Si lo mantienes en el Header.tsx, asegúrate de que el Header.tsx
                NO tenga transformaciones propias.
            */}
          </AuthProvider>
        </LanguageProvider>
        </TenantProvider>
      </body>
    </html>
  );
}
