import type { MetadataRoute } from "next";
import { getTenant, MASTER_TENANT_ID } from "./lib/tenant";
import { publicCommunities, siteOrigin } from "./lib/site";
import { LANG_CODES } from "./lib/lang";

export const dynamic = "force-dynamic";

/**
 * 🗺️ Mapa del sitio para buscadores e IA, según el dominio de la visita.
 * Umbral: sus páginas públicas y sus comunidades. Una marca blanca: su portada, explorar y sus
 * comunidades (nada de Umbral).
 * Cada página trae sus versiones por idioma (?lang=es, ?lang=en, …): el sitio cambia de idioma
 * en la misma dirección, así los buscadores pueden leer todas.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const tenant = await getTenant();
  const origin = await siteOrigin();
  const isMaster = tenant.id === MASTER_TENANT_ID;
  const now = new Date();

  const withLangs = (path: string) => {
    const url = `${origin}${path}`;
    return {
      url,
      alternates: {
        languages: Object.fromEntries(LANG_CODES.map((l) => [l, `${url}${url.includes("?") ? "&" : "?"}lang=${l}`])),
      },
    };
  };

  const pages: { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" }[] = isMaster
    ? [
        { path: "/", priority: 1, changeFrequency: "weekly" },
        { path: "/pricing", priority: 0.9, changeFrequency: "monthly" },
        { path: "/faq", priority: 0.9, changeFrequency: "monthly" },
        { path: "/explore", priority: 0.9, changeFrequency: "daily" },
        { path: "/predator", priority: 0.8, changeFrequency: "monthly" },
        { path: "/white-label", priority: 0.8, changeFrequency: "monthly" },
        { path: "/home", priority: 0.6, changeFrequency: "monthly" },
        { path: "/superiority", priority: 0.5, changeFrequency: "monthly" },
        { path: "/governance", priority: 0.4, changeFrequency: "monthly" },
        { path: "/support", priority: 0.4, changeFrequency: "monthly" },
        { path: "/register", priority: 0.5, changeFrequency: "monthly" },
        { path: "/terms", priority: 0.3, changeFrequency: "monthly" },
        { path: "/privacy", priority: 0.3, changeFrequency: "monthly" },
      ]
    : [
        { path: "/", priority: 1, changeFrequency: "weekly" },
        { path: "/explore", priority: 0.9, changeFrequency: "daily" },
        { path: "/register", priority: 0.5, changeFrequency: "monthly" },
      ];

  const communities = await publicCommunities(tenant);

  return [
    ...pages.map((p) => ({ ...withLangs(p.path), lastModified: now, changeFrequency: p.changeFrequency, priority: p.priority })),
    ...communities.map((c) => ({
      ...withLangs(`/${c.slug}`),
      lastModified: c.updatedAt ? new Date(c.updatedAt) : now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
