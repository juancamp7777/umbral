// 🧭 Datos del sitio para buscadores e IA (SERVER-ONLY: usa next/headers).
// Dirección del sitio según el dominio de la visita (Umbral o una marca blanca) y las
// comunidades públicas de esa marca, para el mapa del sitio, llms.txt y los metadatos.

import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { MASTER_TENANT_ID, type Tenant } from "./tenant";

export const MASTER_URL = "https://umbral.network";

/** Origen de la visita: https://umbral.network, https://marca.umbral.network o el dominio propio. */
export async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = (h.get("host") || "").split(",")[0].trim().toLowerCase();
  if (!host) return MASTER_URL;
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) return `http://${host}`;
  if (host.endsWith(".vercel.app") || host === "www.umbral.network") return MASTER_URL;
  return `https://${host}`;
}

export type PublicCommunity = { slug: string; title: string; description: string; updatedAt: string | null };

/**
 * Comunidades activas de una marca (Umbral = las suyas). Solo datos públicos: nombre,
 * descripción corta y enlace. Si la base no responde, devuelve una lista vacía.
 */
export async function publicCommunities(tenant: Tenant, limit = 200): Promise<PublicCommunity[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const base = supabase.from("communities").select("slug, title, description, status, created_at").not("slug", "is", null);
    const scoped =
      tenant.id === MASTER_TENANT_ID ? base.or(`tenant_id.is.null,tenant_id.eq.${MASTER_TENANT_ID}`) : base.eq("tenant_id", tenant.id);
    const { data, error } = await scoped.order("created_at", { ascending: false }).limit(limit);
    if (error || !data) return [];
    return data
      .filter((c: any) => (c.status ?? "active") === "active")
      .filter((c: any) => typeof c.slug === "string" && /^[a-z0-9][a-z0-9-]{0,80}$/i.test(c.slug))
      .map((c: any) => ({
        slug: c.slug,
        title: String(c.title || c.slug).trim().slice(0, 120),
        description: String(c.description || "").replace(/\s+/g, " ").trim().slice(0, 300),
        updatedAt: c.created_at || null,
      }));
  } catch {
    return [];
  }
}

/** Una comunidad activa de esta marca por su dirección (/su-nombre), o null. */
export async function communityBySlug(tenant: Tenant, slug: string): Promise<PublicCommunity | null> {
  if (!/^[a-z0-9][a-z0-9-]{0,80}$/i.test(slug)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const base = supabase.from("communities").select("slug, title, description, status, created_at").eq("slug", slug);
    const scoped =
      tenant.id === MASTER_TENANT_ID ? base.or(`tenant_id.is.null,tenant_id.eq.${MASTER_TENANT_ID}`) : base.eq("tenant_id", tenant.id);
    const { data } = await scoped.limit(1).maybeSingle();
    if (!data || (data.status ?? "active") !== "active") return null;
    return {
      slug: data.slug,
      title: String(data.title || data.slug).trim().slice(0, 120),
      description: String(data.description || "").replace(/\s+/g, " ").trim().slice(0, 300),
      updatedAt: data.created_at || null,
    };
  } catch {
    return null;
  }
}
