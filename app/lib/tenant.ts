// 🏷️ WHITE-LABEL — resolución de tenant (SERVER-ONLY: usa next/headers).
// Las constantes/tipos client-safe viven en ./tenant-constants.

import { cache } from "react";
import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { WHITE_LABEL } from "./config";
import { type Tenant, MASTER_TENANT_ID, MASTER_TENANT, isTenantLive } from "./tenant-constants";

export type { Tenant } from "./tenant-constants";
export { MASTER_TENANT_ID, MASTER_TENANT } from "./tenant-constants";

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

// Lookup en DB por host (solo con WHITE_LABEL=true y host no-maestro).
async function fetchTenantByHost(host: string): Promise<Tenant | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const supabase = createClient(url, key);

  let query;
  if (host.endsWith(".umbral.network")) {
    const slug = host.replace(".umbral.network", "");
    query = supabase.from("tenants").select("*").eq("slug", slug).eq("status", "active").maybeSingle();
  } else {
    query = supabase.from("tenants").select("*").eq("custom_domain", host).eq("status", "active").maybeSingle();
  }
  const { data } = await query;
  // Una marca sin pagar o vencida no se muestra: el dominio cae al maestro (Umbral)
  return data && isTenantLive(data as Tenant) ? (data as Tenant) : null;
}

// Resuelve el tenant del request actual. Cacheado por request.
export const getTenant = cache(async (): Promise<Tenant> => {
  if (!WHITE_LABEL) return MASTER_TENANT; // flag OFF → maestro, sin leer host ni DB

  const h = await headers();
  const host = normalizeHost(h.get("host") || "");
  if (isMasterHost(host)) return MASTER_TENANT;

  const t = await fetchTenantByHost(host);
  return t || MASTER_TENANT; // fallback al maestro: nunca romper el render
});
