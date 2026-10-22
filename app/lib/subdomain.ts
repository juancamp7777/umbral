import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * 🌐 Crea el subdominio de una marca blanca (cliente.umbral.network) sin intervención:
 *  1) lo agrega al proyecto de Vercel (Vercel emite el certificado solo),
 *  2) crea el registro CNAME en Cloudflare (sin proxy, apuntando a Vercel).
 * Es idempotente: si ya existe en cualquiera de los dos lados, sigue.
 *
 * Necesita en Vercel (Production): VERCEL_API_TOKEN, CLOUDFLARE_DNS_TOKEN y CLOUDFLARE_ZONE_ID.
 * Si faltan, deja la marca en "manual" y avisa por Telegram con los pasos para hacerlo a mano.
 */

const APEX = "umbral.network";
const PROJECT_ID = process.env.VERCEL_PROJECT_ID || "prj_CaUU8JQP40wmaFelF26AWsKTUGBI";
const TEAM_ID = process.env.VERCEL_TEAM_ID || "team_smpenKGyOZvw2xL8GN9PviQY";
const TIMEOUT_MS = 10_000;

export type SubdomainResult = { status: "ready" | "manual" | "error"; error?: string };

async function call(url: string, init: RequestInit) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, body: body as any };
  } finally {
    clearTimeout(t);
  }
}

export async function provisionSubdomain(slug: string): Promise<SubdomainResult> {
  const vercel = process.env.VERCEL_API_TOKEN;
  const cf = process.env.CLOUDFLARE_DNS_TOKEN;
  const zone = process.env.CLOUDFLARE_ZONE_ID;
  if (!/^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$/.test(slug)) return { status: "error", error: "slug inválido" };
  if (!vercel || !cf || !zone) return { status: "manual", error: "faltan VERCEL_API_TOKEN, CLOUDFLARE_DNS_TOKEN o CLOUDFLARE_ZONE_ID" };
  const host = `${slug}.${APEX}`;

  try {
    // 1) Vercel: agregar el dominio al proyecto (409/400 "ya existe" = listo)
    const v = await call(`https://api.vercel.com/v10/projects/${PROJECT_ID}/domains?teamId=${TEAM_ID}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${vercel}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: host }),
    });
    const vCode = String(v.body?.error?.code || "");
    if (!v.ok && !(v.status === 409 || vCode === "domain_already_in_use_by_project" || vCode === "domain_already_exists")) {
      return { status: "error", error: `Vercel ${v.status} ${vCode || v.body?.error?.message || ""}`.trim() };
    }

    // 2) Cloudflare: CNAME sin proxy (si ya hay uno con ese nombre, se deja)
    const existing = await call(`https://api.cloudflare.com/client/v4/zones/${zone}/dns_records?name=${encodeURIComponent(host)}`, {
      headers: { Authorization: `Bearer ${cf}` },
    });
    if (!existing.ok) return { status: "error", error: `Cloudflare ${existing.status}` };
    if (!(existing.body?.result || []).length) {
      const c = await call(`https://api.cloudflare.com/client/v4/zones/${zone}/dns_records`, {
        method: "POST",
        headers: { Authorization: `Bearer ${cf}`, "Content-Type": "application/json" },
        body: JSON.stringify({ type: "CNAME", name: slug, content: "cname.vercel-dns.com", proxied: false, ttl: 1, comment: "Marca blanca de Umbral" }),
      });
      if (!c.ok) return { status: "error", error: `Cloudflare ${c.status} ${c.body?.errors?.[0]?.message || ""}`.trim() };
    }
    return { status: "ready" };
  } catch (e: any) {
    return { status: "error", error: e?.name === "AbortError" ? "tiempo de espera agotado" : String(e?.message || e) };
  }
}

/** Crea el subdominio de una marca y guarda el resultado en la tabla. */
export async function provisionTenantDomain(admin: SupabaseClient, tenantId: string): Promise<SubdomainResult> {
  const { data: t } = await admin.from("tenants").select("slug, plan, domain_status").eq("id", tenantId).maybeSingle();
  if (!t || t.plan === "master") return { status: "error", error: "marca no encontrada" };
  if (t.domain_status === "ready") return { status: "ready" };
  const r = await provisionSubdomain(t.slug);
  await admin.from("tenants").update({ domain_status: r.status, domain_error: r.error || null }).eq("id", tenantId);
  return r;
}
