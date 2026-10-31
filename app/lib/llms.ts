// 🤖 llms.txt: el resumen de Umbral (o de una marca blanca) para asistentes de IA, en Markdown,
// según https://llmstxt.org. SERVER-ONLY (lee el dominio y la base).
// Todo lo que dice tiene que ser cierto hoy: precios y funciones salen de lo mismo que muestra
// el sitio (lib/faq.ts y /pricing).

import { getTenant, MASTER_TENANT_ID } from "./tenant";
import { publicCommunities, siteOrigin, type PublicCommunity } from "./site";
import { faqSections } from "./faq";

function communityLines(origin: string, list: PublicCommunity[]): string[] {
  return list.map((c) => `- [${c.title.replace(/[\[\]]/g, "")}](${origin}/${c.slug})${c.description ? `: ${c.description}` : ""}`);
}

function faqMarkdown(lang: "es" | "en"): string[] {
  const out: string[] = [];
  for (const section of faqSections(lang)) {
    out.push(`### ${section.title}`, "");
    for (const item of section.items) out.push(`**${item.q}**`, item.a, "");
  }
  return out;
}

export async function buildLlmsTxt({ full }: { full: boolean }): Promise<string> {
  const tenant = await getTenant();
  const origin = await siteOrigin();
  const communities = await publicCommunities(tenant, 100);

  if (tenant.id !== MASTER_TENANT_ID) {
    const lines = [
      `# ${tenant.name}`,
      "",
      `> ${tenant.tagline || `${tenant.name}: comunidades, clases y recursos.`}`,
      "",
      "## Comunidades",
      ...(communities.length ? communityLines(origin, communities) : ["- Todavía no hay comunidades públicas."]),
      "",
      "## Páginas",
      `- [Explorar comunidades](${origin}/explore)`,
      `- [Crear una cuenta](${origin}/register)`,
      "",
    ];
    return lines.join("\n");
  }

  const lines = [
    "# Umbral",
    "",
    "> Umbral (umbral.network) es una plataforma para crear y monetizar comunidades online: publicaciones, sala en vivo con subtítulos y voz traducidos a 13 idiomas, clases grabadas, recursos para descargar, misiones y niveles. Fundar una comunidad es gratis: Umbral solo cobra una comisión cuando el creador vende (5%, que baja a 4% y a 3% con las ventas).",
    "",
    "> In English: Umbral is a platform to build and monetize online communities: posts, a live room with captions and voice translated into 13 languages, recorded classes, downloadable resources, missions and levels. Founding a community is free; Umbral only takes a fee when the creator sells (5%, going down to 4% and 3% as sales grow).",
    "",
    "Umbral lo opera Nexus Flow, en Colombia; su fundador es Juan Sebastián Campos Malaver. La plataforma funciona en español, inglés, portugués, alemán, ruso y francés.",
    "",
    "## Para quién",
    "- Creadores, profesores, coaches y expertos que quieren enseñar y vender a una comunidad propia.",
    "- Personas que buscan comunidades para aprender: entrar es gratis.",
    "",
    "## Qué incluye",
    "- Comunidad con página propia: publicaciones, recursos (PDF, enlaces, videos), miembros, misiones y medallas.",
    "- Sala en vivo con video, con subtítulos y voz traducidos a 13 idiomas; clases grabadas con subtítulos y chat; clases programadas con enlace para invitar.",
    "- Ventas de productos, recursos y clases: lo que pagan por PayPal le llega directo al creador.",
    "- Energía (⚡) y niveles: recompensas por participar que desbloquean recursos y clases.",
    "- MarketPredator: radar de clientes que busca en internet, en muchos idiomas, a personas que piden lo que el creador ofrece y le redacta el primer mensaje.",
    "- Marca blanca: la plataforma con el logo, el nombre, los colores y el dominio del cliente.",
    "",
    "## Precios",
    "- Fundar una comunidad: gratis, sin mensualidad ni costo por miembro.",
    "- Comisión por venta: 5% al empezar, 4% después de unos US$2.000 en ventas y 3% después de unos US$10.000.",
    "- Entrar a las comunidades: gratis.",
    "- MarketPredator: US$29 por 30 días.",
    "- Créditos de IA: US$9 (50 créditos), US$29 (250) y US$99 (1.000).",
    "- Marca blanca: US$49 por 30 días.",
    "",
    "## Páginas",
    `- [Precios](${origin}/pricing): qué es gratis y cuánto cobra Umbral.`,
    `- [Preguntas frecuentes](${origin}/faq): respuestas cortas sobre precios, cobros, clases y marca propia.`,
    `- [Explorar comunidades](${origin}/explore): comunidades abiertas para unirse.`,
    `- [MarketPredator](${origin}/predator): el radar de clientes.`,
    `- [Marca blanca](${origin}/white-label): Umbral con marca propia.`,
    `- [Crear una cuenta](${origin}/register)`,
    `- [Soporte](${origin}/support): o escribir a umbral.communities@gmail.com.`,
    "",
    "## Comunidades",
    ...(communities.length ? communityLines(origin, communities) : ["- Todavía no hay comunidades públicas."]),
    "",
  ];

  if (full) {
    lines.push("## Preguntas frecuentes", "", ...faqMarkdown("es"), "## Frequently asked questions", "", ...faqMarkdown("en"));
  } else {
    lines.push(
      "## Optional",
      `- [Todas las preguntas frecuentes, en español e inglés](${origin}/llms-full.txt)`,
      `- [Términos](${origin}/terms)`,
      `- [Privacidad](${origin}/privacy)`,
      "",
    );
  }
  return lines.join("\n");
}

export function llmsResponse(body: string): Response {
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
