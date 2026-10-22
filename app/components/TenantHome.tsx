"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import type { Tenant } from "@/lib/tenant-constants";

/**
 * 🏷️ Portada de una marca blanca (cliente.umbral.network o su dominio).
 * Muestra SU logo, SU nombre, SU frase y SUS comunidades, con sus colores. Nada dice "Umbral".
 */
export default function TenantHome({ tenant }: { tenant: Tenant }) {
  const { lang } = useLang();
  const { isAuthenticated } = useAuth();
  const [communities, setCommunities] = useState<any[] | null>(null);

  useEffect(() => {
    supabase
      .from("community_stats")
      .select("id, title, description, slug, category, post_count, resource_count")
      .eq("tenant_id", tenant.id)
      .order("post_count", { ascending: false })
      .limit(12)
      .then(({ data }) => setCommunities(data || []));
  }, [tenant.id]);

  const primary = tenant.brand_primary || "#9333ea";
  const accent = tenant.brand_accent || "#10b981";

  return (
    <main className="min-h-screen text-white" style={{ background: `radial-gradient(1200px 600px at 50% -10%, ${primary}33, transparent 60%), #060508` }}>
      <header className="max-w-6xl mx-auto px-5 py-5 flex items-center gap-3">
        {tenant.logo_url ? (
          <img src={tenant.logo_url} alt={tenant.name} className="h-9 w-auto max-w-[180px] object-contain" />
        ) : (
          <span className="h-9 w-9 rounded-xl grid place-items-center font-black" style={{ background: primary }}>
            {tenant.name.charAt(0).toUpperCase()}
          </span>
        )}
        {(!tenant.logo_url || tenant.show_name !== false) && <span className="font-display text-xl font-bold">{tenant.name}</span>}
        <nav className="ml-auto flex items-center gap-2">
          <Link href="/explore" className="hidden sm:inline px-4 py-2 rounded-full text-sm font-bold text-white/80 hover:text-white">
            {tL(lang, "Comunidades", "Communities")}
          </Link>
          <Link href={isAuthenticated ? "/explore" : "/login"} className="px-4 py-2 rounded-full text-sm font-bold border border-white/15 hover:bg-white/5">
            {isAuthenticated ? tL(lang, "Ir a mi panel", "Go to my dashboard") : tL(lang, "Entrar", "Log in")}
          </Link>
        </nav>
      </header>

      <section className="max-w-4xl mx-auto px-5 pt-16 pb-14 text-center">
        {tenant.logo_url && (
          <img src={tenant.logo_url} alt="" aria-hidden className="mx-auto h-20 w-auto max-w-[280px] object-contain mb-8" />
        )}
        <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight leading-[1.02]">
          {tenant.tagline || tenant.name}
        </h1>
        {tenant.tagline && <p className="mt-4 text-lg text-white/60">{tenant.name}</p>}
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href={isAuthenticated ? "/explore" : "/register"} className="px-7 py-3.5 rounded-full font-bold text-black" style={{ background: accent }}>
            {isAuthenticated ? tL(lang, "Ver comunidades", "See communities") : tL(lang, "Crear mi cuenta gratis", "Create my free account")}
          </Link>
          {!isAuthenticated && (
            <Link href="/login" className="px-7 py-3.5 rounded-full font-bold border border-white/15 hover:bg-white/5">
              {tL(lang, "Ya tengo cuenta", "I already have an account")}
            </Link>
          )}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 pb-24">
        <h2 className="font-display text-2xl font-bold mb-5">{tL(lang, "Comunidades", "Communities")}</h2>
        {communities === null ? (
          <p className="text-white/40 text-sm">{tL(lang, "Cargando…", "Loading…")}</p>
        ) : communities.length === 0 ? (
          <p className="text-white/50 text-sm">{tL(lang, "Muy pronto vas a encontrar aquí las comunidades.", "Communities will show up here very soon.")}</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {communities.map((c) => (
              <Link key={c.id} href={`/${c.slug}`} className="group rounded-3xl border border-white/10 bg-[#0c0b11] p-5 hover:border-white/25 transition-colors">
                <div className="h-24 rounded-2xl mb-4" style={{ background: `linear-gradient(135deg, ${primary}88, ${accent}55)` }} />
                <p className="font-display text-lg font-bold group-hover:underline underline-offset-4">{c.title}</p>
                {c.description && <p className="text-sm text-white/55 mt-1 line-clamp-2">{c.description}</p>}
                <p className="text-[12px] text-white/40 mt-3">
                  {tL(lang, `${c.post_count || 0} publicaciones · ${c.resource_count || 0} recursos`, `${c.post_count || 0} posts · ${c.resource_count || 0} resources`)}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
