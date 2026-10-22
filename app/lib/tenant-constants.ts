// 🏷️ WHITE-LABEL — constantes/tipos client-safe (SIN imports de server).
// Se separan de tenant.ts (que usa next/headers, solo server) para poder
// importarlas desde componentes cliente.

export type Tenant = {
  id: string;
  owner_id: string | null;
  slug: string;
  custom_domain: string | null;
  name: string;
  logo_url: string | null;
  brand_primary: string;
  brand_accent: string;
  nucleo_enabled: boolean;
  status: string;
  plan: string;
  plan_expires_at?: string | null;
  /** Mostrar el nombre al lado del logo (false cuando el logo ya trae el nombre). */
  show_name?: boolean;
  /** Frase de la portada de la marca. */
  tagline?: string | null;
};

/** Una marca blanca solo se muestra si está activa y con el plan pagado y vigente. */
export function isTenantLive(t: Pick<Tenant, "status" | "plan" | "plan_expires_at"> | null | undefined): boolean {
  if (!t || t.status !== "active") return false;
  if (t.plan === "master") return true;
  if (t.plan !== "whitelabel") return false;
  return !t.plan_expires_at || new Date(t.plan_expires_at).getTime() > Date.now();
}

export const MASTER_TENANT_ID = "a1a1a1a1-0000-4000-8000-000000000001";

// Maestro por defecto: EXACTAMENTE la marca actual de Umbral (y fallback seguro).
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
  plan_expires_at: null,
  show_name: true,
  tagline: null,
};
