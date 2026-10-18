"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import { Globe, Palette, Sparkles, Check } from "lucide-react";

export default function WhiteLabelPage() {
  const { user, isLoading } = useAuth();
  const { lang } = useLang();
  const es = lang === "es";
  const router = useRouter();

  const [tenant, setTenant] = useState<any>(null);
  const [checking, setChecking] = useState(true);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [primary, setPrimary] = useState("#9333ea");
  const [accent, setAccent] = useState("#10b981");
  const [logo, setLogo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) { setChecking(false); return; }
    (async () => {
      const { data } = await supabase.from("tenants").select("*").eq("owner_id", user.id).maybeSingle();
      setTenant(data || null);
      setChecking(false);
    })();
  }, [user?.id]);

  const active =
    tenant?.plan === "whitelabel" &&
    (!tenant?.plan_expires_at || new Date(tenant.plan_expires_at) > new Date());

  const goActivate = (tid: string) =>
    router.push(`/membership?type=whitelabel&tenant=${tid}&price=49`);

  const createTenant = async () => {
    setErr(null); setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { setErr(es ? "Inicia sesión primero." : "Log in first."); setBusy(false); return; }
      const res = await fetch("/api/tenant/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ name, slug, brand_primary: primary, brand_accent: accent, logo_url: logo }),
      });
      const data = await res.json();
      if (!res.ok) {
        const map: Record<string, string> = {
          SLUG_INVALIDO: es ? "Ese enlace no es válido (3–30: letras, números, guiones)." : "Invalid link (3–30: letters, numbers, hyphens).",
          SLUG_RESERVADO: es ? "Ese enlace está reservado." : "That link is reserved.",
          SLUG_OCUPADO: es ? "Ese enlace ya está tomado." : "That link is already taken.",
          YA_TIENES_TENANT: es ? "Ya tienes tu Umbral creado." : "You already have your Umbral.",
          NO_AUTENTICADO: es ? "Inicia sesión primero." : "Log in first.",
        };
        setErr(map[data.error] || data.detail || data.error || "Error");
        if (data.error === "YA_TIENES_TENANT") { const { data: t } = await supabase.from("tenants").select("*").eq("owner_id", user!.id).maybeSingle(); setTenant(t); }
        setBusy(false);
        return;
      }
      goActivate(data.id);
    } catch (e: any) {
      setErr(e.message); setBusy(false);
    }
  };

  if (isLoading || checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-6">
        <h1 className="text-4xl font-[1000] italic uppercase tracking-tighter text-white">
          {es ? "Tu propia plataforma" : "Your own platform"}
        </h1>
        <p className="text-gray-400 max-w-md">
          {es ? "Inicia sesión para armar tu Umbral con tu dominio y tu marca." : "Log in to build your Umbral with your own domain and brand."}
        </p>
        <a href="/login?redirect=/white-label" className="bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs px-10 py-4 rounded-2xl">
          {es ? "Iniciar sesión" : "Log in"}
        </a>
      </main>
    );
  }

  return (
    <main className="min-h-screen max-w-3xl mx-auto px-6 py-16">
      <div className="text-center mb-10">
        <p className="text-[11px] font-black uppercase tracking-[0.5em] text-blue-400 mb-3">
          {es ? "Herramienta de lujo" : "Luxury tool"}
        </p>
        <h1 className="text-5xl md:text-6xl font-[1000] italic uppercase tracking-tighter text-white leading-[0.95]">
          {es ? (<>Tu propio <span className="text-blue-500">Umbral</span></>) : (<>Your own <span className="text-blue-500">Umbral</span></>)}
        </h1>
        <p className="mt-4 text-gray-400 max-w-xl mx-auto">
          {es
            ? "Tu dominio, tu logo, tus colores, tus comunidades — sobre el mismo motor. Crear y aprender es gratis; tener tu plataforma de marca es el plan premium."
            : "Your domain, your logo, your colors, your communities — on the same engine. Creating and learning is free; having your branded platform is the premium plan."}
        </p>
      </div>

      {/* Ya tiene tenant */}
      {tenant ? (
        <div className="bg-[#0a0a0a] border border-blue-500/20 rounded-[32px] p-8 space-y-5">
          <div className="flex items-center gap-3">
            <Globe className="w-6 h-6 text-blue-500" />
            <h2 className="text-2xl font-black italic uppercase tracking-tight text-white">{tenant.name}</h2>
            {active && (
              <span className="ml-auto flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
                <Check size={12} /> {es ? "Activo" : "Active"}
              </span>
            )}
          </div>
          <div className="text-sm text-gray-400 font-mono">
            {es ? "Tu subdominio" : "Your subdomain"}:{" "}
            <span className="text-blue-400">{tenant.slug}.umbral.network</span>
          </div>
          <div className="flex gap-3">
            <span className="w-8 h-8 rounded-lg border border-white/10" style={{ background: tenant.brand_primary }} />
            <span className="w-8 h-8 rounded-lg border border-white/10" style={{ background: tenant.brand_accent }} />
          </div>
          {active ? (
            <p className="text-[11px] text-gray-500 uppercase tracking-widest">
              {es ? "Plan white-label activo." : "White-label plan active."}
              {tenant.plan_expires_at && <> {es ? "Vence" : "Renews"}: {new Date(tenant.plan_expires_at).toLocaleDateString()}</>}
            </p>
          ) : (
            <button onClick={() => goActivate(tenant.id)} className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs px-8 py-4 rounded-2xl">
              {es ? "Activar white-label — $49 / 30 días" : "Activate white-label — $49 / 30 days"}
            </button>
          )}
        </div>
      ) : (
        /* Form de creación */
        <div className="bg-[#0a0a0a] border border-blue-500/20 rounded-[32px] p-8 space-y-6">
          <div className="flex items-center gap-2 text-blue-400"><Sparkles size={16} /><span className="text-[10px] font-black uppercase tracking-widest">{es ? "Arma tu plataforma" : "Build your platform"}</span></div>

          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{es ? "Nombre de tu marca" : "Your brand name"}</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={es ? "Academia Alfa" : "Alpha Academy"} className="mt-2 w-full bg-black border border-white/10 rounded-2xl p-4 text-sm text-gray-200 focus:border-blue-500/50 outline-none" />
          </div>

          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{es ? "Tu enlace (subdominio)" : "Your link (subdomain)"}</label>
            <div className="mt-2 flex items-center bg-black border border-white/10 rounded-2xl overflow-hidden focus-within:border-blue-500/50">
              <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="academia-alfa" className="flex-1 bg-transparent p-4 text-sm text-gray-200 outline-none" />
              <span className="px-4 text-xs text-gray-500 font-mono">.umbral.network</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-blue-400 flex items-center gap-1"><Palette size={12} /> {es ? "Color de marca" : "Brand color"}</label>
              <div className="mt-2 flex items-center gap-3 bg-black border border-white/10 rounded-2xl p-2">
                <input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} className="w-10 h-10 rounded-lg bg-transparent border-0 cursor-pointer" />
                <span className="text-xs text-gray-400 font-mono uppercase">{primary}</span>
              </div>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-blue-400 flex items-center gap-1"><Palette size={12} /> {es ? "Color de acción" : "Action color"}</label>
              <div className="mt-2 flex items-center gap-3 bg-black border border-white/10 rounded-2xl p-2">
                <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-10 h-10 rounded-lg bg-transparent border-0 cursor-pointer" />
                <span className="text-xs text-gray-400 font-mono uppercase">{accent}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{es ? "URL de tu logo (opcional)" : "Your logo URL (optional)"}</label>
            <input value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="https://…/logo.png" className="mt-2 w-full bg-black border border-white/10 rounded-2xl p-4 text-sm text-gray-200 focus:border-blue-500/50 outline-none" />
          </div>

          {err && <p className="text-[11px] text-red-400 font-bold uppercase tracking-widest">{err}</p>}

          <button onClick={createTenant} disabled={busy || !name || !slug} className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-black uppercase tracking-widest text-xs px-8 py-4 rounded-2xl transition-all active:scale-95">
            {busy ? (es ? "Creando…" : "Creating…") : (es ? "Crear y activar — $49 / 30 días" : "Create & activate — $49 / 30 days")}
          </button>
          <p className="text-center text-[9px] text-gray-600 uppercase tracking-[0.3em]">
            {es ? "Primero creas tu plataforma, luego el pago la activa." : "First you create your platform, then payment activates it."}
          </p>
        </div>
      )}
    </main>
  );
}
