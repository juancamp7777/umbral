// 🧩 Datos estructurados (schema.org, JSON-LD) para buscadores e IA.
// Solo hechos que el sitio ya muestra: nada de reseñas ni calificaciones inventadas.

import { tL } from "./languages";
import { LANG_CODES } from "./lang";

export const SITE = "https://umbral.network";
const ORG_ID = `${SITE}/#organization`;
const SUPPORT_EMAIL = "umbral.communities@gmail.com";

/** <script type="application/ld+json"> seguro (sin cerrar etiquetas por accidente). */
export function jsonLdScript(data: unknown) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/** Umbral como organización, sitio web y aplicación, con sus precios reales. */
export function umbralGraph(lang: string) {
  const usd = (price: string, name: string, description?: string) => ({
    "@type": "Offer",
    name,
    price,
    priceCurrency: "USD",
    ...(description ? { description } : {}),
    url: `${SITE}/pricing`,
  });
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: "Umbral",
        url: SITE,
        logo: `${SITE}/logo-512.png`,
        email: SUPPORT_EMAIL,
        founder: { "@type": "Person", name: "Juan Sebastián Campos Malaver" },
        parentOrganization: { "@type": "Organization", name: "Nexus Flow" },
        address: { "@type": "PostalAddress", addressCountry: "CO" },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: SUPPORT_EMAIL,
          url: `${SITE}/support`,
          availableLanguage: [...LANG_CODES],
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        url: SITE,
        name: "Umbral",
        inLanguage: [...LANG_CODES],
        publisher: { "@id": ORG_ID },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE}/#app`,
        name: "Umbral",
        url: SITE,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: tL(lang, "Plataforma de comunidades online", "Online community platform"),
        operatingSystem: "Web",
        inLanguage: [...LANG_CODES],
        publisher: { "@id": ORG_ID },
        description: tL(
          lang,
          "Plataforma para crear y monetizar comunidades online: publicaciones, sala en vivo con subtítulos y voz traducidos a 13 idiomas, clases grabadas, recursos, misiones y niveles. Fundar es gratis; Umbral cobra una comisión solo cuando el creador vende.",
          "Platform to build and monetize online communities: posts, a live room with captions and voice translated into 13 languages, recorded classes, resources, missions and levels. Founding is free; Umbral only takes a fee when the creator sells.",
        ),
        featureList: [
          tL(lang, "Sala en vivo con subtítulos y voz traducidos a 13 idiomas", "Live room with translated captions and voice in 13 languages"),
          tL(lang, "Clases grabadas con subtítulos y chat", "Recorded classes with captions and chat"),
          tL(lang, "Eventos y clases programadas con enlace para invitar", "Events and scheduled classes with an invite link"),
          tL(lang, "Vende productos, recursos y clases: lo que pagan por PayPal te llega directo", "Sell products, resources and classes: PayPal payments go straight to you"),
          tL(lang, "Energía, niveles, misiones y medallas", "Energy, levels, missions and badges"),
          "MarketPredator",
          tL(lang, "Marca blanca con tu dominio", "White label with your own domain"),
        ],
        offers: [
          usd(
            "0",
            tL(lang, "Crear una comunidad", "Create a community"),
            tL(
              lang,
              "Gratis, sin mensualidad ni costo por miembro. Comisión por venta: 5%, que baja a 4% y a 3% con las ventas.",
              "Free, with no monthly fee and no per-member cost. Fee per sale: 5%, going down to 4% and 3% as sales grow.",
            ),
          ),
          usd("29", tL(lang, "MarketPredator (30 días)", "MarketPredator (30 days)")),
          usd("9", tL(lang, "Créditos de IA (50)", "AI credits (50)")),
          usd("29", tL(lang, "Créditos de IA (250)", "AI credits (250)")),
          usd("99", tL(lang, "Créditos de IA (1.000)", "AI credits (1,000)")),
          usd("49", tL(lang, "Marca blanca (30 días)", "White label (30 days)")),
        ],
      },
    ],
  };
}
