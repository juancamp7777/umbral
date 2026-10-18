// 🏷️ WHITE-LABEL — resolución de tenant (server-side)
//
// tenant = creador/organización. umbral.network = tenant maestro.
// Con WHITE_LABEL=false, getTenant() devuelve el maestro SIN leer host ni DB
// (comportamiento idéntico al actual). Con true, resuelve por dominio.

import { cache } from "react";
import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { WHITE_LABEL } from "./config";

export type Tenant = {
  id: string;
  owner_id: string | null;
  slug: string;
  custom_domain: string | null;
  name: string;
  logo_url: string | null;
  brand_primary: string;   // color de marca (violeta por defecto)
  brand_accent: string;    // color de dinero/acción (verde por defecto)
  nucleo_enabled: boolean;
  status: string;
  plan: string;
};

export const MASTER_TENANT_ID = "a1a1a1a1-0000-4000-8000-000000000001";

// Maestro por defecto: EXACTAMENTE la marca actual de Umbral.
// (También es el fallback si una resolución falla, para nunca romper el sitio.)
export const MASTER_TENANT: Tenant = {
  id: MASTER_TENANT_ID,
  owner_id: null,
  slug: "umbral",
  custom_domain: "umbral.network",
  name: "Umbral",
  logo_url: null,
  brand_primary: "#9333ea",
  brand_accent: "#10b981",
  nucleo_enabled: true,
  status: "active",
  plan: "master",
};

function normalizeHost(raw: string): string {
  return (raw || "").split(":")[0].trim().toLowerCase();
}

// ¿Este host es el propio Umbral / infra (no un tenant blanco)?
function isMasterHost(host: string): boolean {
  return (
    host === "" ||
    host === "umbral.network" ||
    host === "www.umbral.network" ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".vercel.app")
  );
}

// Lookup en DB por host (solo se usa con WHITE_LABEL=true y host no-maestro).
async function fetchTenantByHost(host: string): Promise<Tenant | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const supabase = createClient(url, key);

  // Subdominio {slug}.umbral.network  o  dominio propio
  let query;
  if (host.endsWith(".umbral.network")) {
    const slug = host.replace(".umbral.network", "");
    query = supabase.from("tenants").select("*").eq("slug", slug).eq("status", "active").maybeSingle();
  } else {
    query = supabase.from("tenants").select("*").eq("custom_domain", host).eq("status", "active").maybeSingle();
  }
  const { data } = await query;
  return (data as Tenant) || null;
}

// Resuelve el tenant del request actual. Cacheado por request (React cache).
export const getTenant = cache(async (): Promise<Tenant> => {
  // Flag apagado → maestro, sin leer host ni DB (idéntico a hoy).
  if (!WHITE_LABEL) return MASTER_TENANT;

  const h = await headers();
  const host = normalizeHost(h.get("host") || "");
  if (isMasterHost(host)) return MASTER_TENANT;

  const t = await fetchTenantByHost(host);
  // Fallback al maestro si no se encuentra (nunca romper el render).
  return t || MASTER_TENANT;
});
