import "./globals.css";
import type { Metadata } from "next";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import "@livekit/components-styles"; // Estilos base de LiveKit
import "@livekit/components-styles/prefabs"; // ✅ ESTE ES VITAL para que el botón de "Chat" y "Mic" se vean pro
import UmbralCodex from "./components/UmbralCodex";

// 🚀 IMPORTACIONES DE LOS MÓDULOS DE EJECUCIÓN
import Header from "./components/Header";
import ExecutionPulse from "./components/ExecutionPulse";
import LockdownOverlay from "./components/LockdownOverlay";
import AscensionTicker from "./components/AscensionTicker";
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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <head>
        {/* 🛰️ CARGA DEL NÚCLEO PADDLE (VITAL PARA EL OVERLAY) */}
        <Script
          src="https://cdn.paddle.com/paddle/v2/paddle.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className="antialiased bg-[#050505] text-white">
        <LanguageProvider>
          <AuthProvider>
            {/* 🛰️ EL CODEX: Inyectado en la corriente de datos del búnker */}
            <UmbralCodex />
            <ExecutionPulse />
            <LockdownOverlay />

            {/* 🏛️ ESTRUCTURA DE AUTORIDAD UNIFICADA (EXTRACCIÓN TOTAL) */}
            <div className="fixed top-0 left-0 w-full z-[7000] group/global-header">
              {/* CAPA 1: EL ALGORITMO (BASE SÓLIDA) */}
              <div className="relative z-[7001] bg-[#050505] border-b border-white/5 h-7">
                <AscensionTicker lang="es" />
              </div>

              {/* CAPA 2: EL HEADER FANTASMA
                  - opacity-0: Lo hace invisible para el motor de renderizado.
                  - scale-95: Lo encoge ligeramente para que no proyecte sombras.
                  - El shadow y el blur SOLO existen en el hover.
              */}
              <div
                className="transition-all duration-500 ease-out transform -translate-y-full opacity-0 group-hover/global-header:translate-y-0 group-hover/global-header:opacity-100 group-hover/global-header:scale-100
                bg-transparent group-hover/global-header:bg-[#050505]/95 
                group-hover/global-header:backdrop-blur-3xl 
                group-hover/global-header:shadow-[0_40px_100px_rgba(0,0,0,1)]"
              >
                <Header />

                {/* FILAMENTO LÁSER (Solo activo en despliegue) */}
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-32 h-[1px] bg-blue-500/20 opacity-0 group-hover/global-header:opacity-100 transition-opacity" />
              </div>

              {/* 🛰️ SENSOR DE ACTIVACIÓN INVISIBLE (Sin fondo, sin sombra) */}
              <div className="absolute top-0 left-0 w-full h-14 -z-10 bg-transparent" />
            </div>
            {/* 5. CONTENIDO PRINCIPAL */}
            <main className="pt-8">{children}</main>

            {/* 📜 NOTA: El Modal debe ser invocado aquí si quieres que no se mueva. 
                Si lo mantienes en el Header.tsx, asegúrate de que el Header.tsx 
                NO tenga transformaciones propias.
            */}
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
