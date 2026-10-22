"use client";
import { tL } from "@/lib/languages";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import { Globe, Palette, Check, Shield, Zap, Users } from "lucide-react";
import BrandLogoUploader from "@/components/BrandLogoUploader";

// 🎨 Skins de ejemplo para el preview en vivo (marca propia de cada creador)
const SKINS = [
  { name: "Academia Alfa", slug: "academia-alfa", primary: "#9333ea", accent: "#10b981", logo: "👑", tag: { es: "Trading & mentoría", en: "Trading & mentorship" } },
  { name: "FitClub", slug: "fitclub", primary: "#f97316", accent: "#84cc16", logo: "💪", tag: { es: "Comunidad fitness", en: "Fitness community" } },
  { name: "CryptoVault", slug: "cryptovault", primary: "#06b6d4", accent: "#eab308", logo: "◈", tag: { es: "Señales cripto", en: "Crypto signals" } },
  { name: "Mindful", slug: "mindful", primary: "#f43f5e", accent: "#14b8a6", logo: "🧘", tag: { es: "Bienestar & hábitos", en: "Wellness & habits" } },
  { name: "Noir Studio", slug: "noir-studio", primary: "#b9a4ff", accent: "#f59e0b", logo: "◆", tag: { es: "Diseño & arte", en: "Design & art" } },
];

function hexA(hex: string, a: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// ▶ Preview: un mini-Umbral que se re-pinta con la marca activa (color+logo+nombre)
function SkinFrame({ skin, lang }: { skin: typeof SKINS[number]; lang: string }) {
  const T = "all .8s cubic-bezier(.4,0,.2,1)";
  return (
    <div
      className="rounded-2xl overflow-hidden border w-full"
      style={{
        background: "#070707",
        borderColor: hexA(skin.primary, 0.35),
        boxShadow: `0 30px 80px -20px ${hexA(skin.primary, 0.45)}, inset 0 0 80px ${hexA(skin.primary, 0.06)}`,
        transition: T,
      }}
    >
      {/* chrome del navegador */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/5" style={{ background: "#0c0c0c" }}>
        <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
        <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
        <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
        <div className="ml-3 flex-1 rounded-md px-3 py-1 text-[10px] font-mono text-gray-400 truncate" style={{ background: "#000", transition: T }}>
          <span style={{ color: skin.accent, transition: T }}>●</span> {skin.slug}.umbral.network
        </div>
      </div>

      {/* header del tenant */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-white/5">
        <div className="h-8 w-8 rounded-lg grid place-items-center text-base" style={{ background: skin.primary, transition: T }}>
          {skin.logo}
        </div>
        <span className="text-base font-[1000] italic tracking-tight text-white">{skin.name}</span>
        <div className="ml-auto flex gap-2">
          {["", ""].map((_, i) => (
            <span key={i} className="px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest" style={{ color: skin.primary, border: `1px solid ${hexA(skin.primary, 0.4)}`, transition: T }}>
              {i === 0 ? (tL(lang, "Comunidades", "Communities")) : (tL(lang, "Bóveda", "Vault"))}
            </span>
          ))}
        </div>
      </div>

      {/* hero del tenant */}
      <div className="px-5 py-7 relative">
        <p className="text-[9px] font-black uppercase tracking-[0.4em] mb-2" style={{ color: skin.primary, transition: T }}>
          {tL(lang, "Tu plataforma", "Your platform")}
        </p>
        <h3 className="text-2xl md:text-3xl font-[1000] italic uppercase tracking-tighter text-white leading-[0.95]">
          {skin.tag[lang === "es" ? "es" : "en"]}
        </h3>
        <div className="mt-4 flex items-center gap-3">
          <span className="px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-black" style={{ background: skin.accent, transition: T }}>
            {tL(lang, "Unirme", "Join")}
          </span>
          <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: skin.accent, transition: T }}>
            {tL(lang, "12 comunidades activas", "12 active communities")}
          </span>
        </div>
      </div>

      {/* cards de comunidad */}
      <div className="grid grid-cols-2 gap-3 px-5 pb-6">
        {[0, 1].map((i) => (
          <div key={i} className="rounded-xl p-4 border" style={{ background: "#0a0a0a", borderColor: hexA(skin.primary, 0.18), transition: T }}>
            <div className="w-full h-12 rounded-lg mb-3" style={{ background: `linear-gradient(135deg, ${hexA(skin.primary, 0.5)}, ${hexA(skin.accent, 0.35)})`, transition: T }} />
            <div className="h-2 w-3/4 rounded bg-white/15 mb-1.5" />
            <div className="h-2 w-1/2 rounded bg-white/8" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WhiteLabelPage() {
  const { user, isLoading } = useAuth();
  const { lang } = useLang();
  const es = lang === "es";
  const router = useRouter();

  // --- showcase ---
  const [active, setActive] = useState(0);
  const paused = useRef(false);
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = setInterval(() => { if (!paused.current) setActive((a) => (a + 1) % SKINS.length); }, 3600);
    return () => clearInterval(id);
  }, []);

  // --- onboarding ---
  const [tenant, setTenant] = useState<any>(null);
  const [checking, setChecking] = useState(true);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [primary, setPrimary] = useState("#9333ea");
  const [accent, setAccent] = useState("#10b981");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // --- edición de marca (tenant existente) ---
  const [editing, setEditing] = useState(false);
  const [eName, setEName] = useState("");
  const [ePrimary, setEPrimary] = useState("#9333ea");
  const [eAccent, setEAccent] = useState("#10b981");
  const [eNucleo, setENucleo] = useState(true);
  const [eShowName, setEShowName] = useState(true);
  const [eTagline, setETagline] = useState("");
  const [saving2, setSaving2] = useState(false);

  useEffect(() => {
    if (!user?.id) { setChecking(false); return; }
    (async () => {
      const { data } = await supabase.from("tenants").select("*").eq("owner_id", user.id).neq("plan", "master").maybeSingle();
      setTenant(data || null);
      if (data) {
        setEName(data.name || ""); setEPrimary(data.brand_primary || "#9333ea");
        setEAccent(data.brand_accent || "#10b981");
        setENucleo(data.nucleo_enabled !== false);
        setEShowName(data.show_name !== false); setETagline(data.tagline || "");
      }
      setChecking(false);
    })();
  }, [user?.id]);

  const activeTenant = tenant?.plan === "whitelabel" && (!tenant?.plan_expires_at || new Date(tenant.plan_expires_at) > new Date());
  const goActivate = (tid: string) => router.push(`/membership?type=whitelabel&tenant=${tid}&price=49`);
  const scrollToForm = () => document.getElementById("crear")?.scrollIntoView({ behavior: "smooth" });

  const createTenant = async () => {
    setErr(null); setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { setErr(tL(lang, "Inicia sesión primero.", "Log in first.")); setBusy(false); return; }
      const res = await fetch("/api/tenant/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ name, slug, brand_primary: primary, brand_accent: accent }),
      });
      const data = await res.json();
      if (!res.ok) {
        const map: Record<string, string> = {
          SLUG_INVALIDO: tL(lang, "Ese enlace no es válido (3–30: letras, números, guiones).", "Invalid link (3–30: letters, numbers, hyphens)."),
          SLUG_RESERVADO: tL(lang, "Ese enlace está reservado.", "That link is reserved."),
          SLUG_OCUPADO: tL(lang, "Ese enlace ya está tomado.", "That link is already taken."),
          YA_TIENES_TENANT: tL(lang, "Ya tienes tu Umbral creado.", "You already have your Umbral."),
          NO_AUTENTICADO: tL(lang, "Inicia sesión primero.", "Log in first."),
        };
        setErr(map[data.error] || data.detail || data.error || "Error");
        if (data.error === "YA_TIENES_TENANT") { const { data: t } = await supabase.from("tenants").select("*").eq("owner_id", user!.id).neq("plan", "master").maybeSingle(); setTenant(t); }
        setBusy(false);
        return;
      }
      goActivate(data.id);
    } catch (e: any) { setErr(e.message); setBusy(false); }
  };

  const [domainBusy, setDomainBusy] = useState(false);
  const retryDomain = async () => {
    setDomainBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/tenant/domain", { method: "POST", headers: { Authorization: `Bearer ${session?.access_token}` } });
      const data = await res.json();
      if (data?.tenant) setTenant(data.tenant);
    } finally { setDomainBusy(false); }
  };

  const saveEdits = async () => {
    setSaving2(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/tenant/update", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ name: eName, brand_primary: ePrimary, brand_accent: eAccent, nucleo_enabled: eNucleo, show_name: eShowName, tagline: eTagline }),
      });
      const data = await res.json();
      if (res.ok && data.tenant) { setTenant(data.tenant); setEditing(false); }
    } finally { setSaving2(false); }
  };

  const skin = SKINS[active];

  return (
    <main className="min-h-screen">
      {/* ===================== HERO + SHOWCASE ===================== */}
      <section className="max-w-6xl mx-auto px-6 pt-16 pb-12 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.5em] text-blue-400 mb-4">
            {tL(lang, "White-label", "White-label")}
          </p>
          <h1 className="text-5xl md:text-6xl font-[1000] italic uppercase tracking-tighter text-white leading-[0.9]">
            {tL(lang, "Deja de alquilar la casa de otro.", "Stop renting someone else's house.")}
          </h1>
          <p className="mt-6 text-gray-400 text-base md:text-lg leading-relaxed max-w-md">
            {es
              ? "Monta TU plataforma: tu dominio, tu logo, tus colores, tus comunidades — sobre el mismo motor de Umbral (IA, pagos, búnker cifrado). No un perfil más en Skool o Discord: una casa que es tuya."
              : "Launch YOUR platform: your domain, your logo, your colors, your communities — on the same Umbral engine (AI, payments, encrypted vault). Not one more profile on Skool or Discord: a house that's yours."}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button onClick={scrollToForm} className="bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs px-9 py-4 rounded-2xl transition-all active:scale-95 shadow-[0_0_40px_rgba(16,185,129,0.35)]">
              {tL(lang, "Crear la mía — $49/30 días", "Create mine — $49/30 days")}
            </button>
            <span className="text-[11px] font-black uppercase tracking-widest text-gray-500">
              {tL(lang, "Crear y aprender es gratis", "Creating & learning is free")}
            </span>
          </div>
        </div>

        {/* showcase en vivo */}
        <div onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}>
          <SkinFrame skin={skin} lang={lang} />
          {/* selector de marca (clic = cambia el skin) */}
          <div className="mt-5 flex flex-wrap gap-2 justify-center">
            {SKINS.map((s, i) => (
              <button
                key={s.slug}
                onClick={() => setActive(i)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black transition-all"
                style={{
                  background: i === active ? hexA(s.primary, 0.18) : "transparent",
                  border: `1px solid ${i === active ? s.primary : "rgba(255,255,255,0.1)"}`,
                  color: i === active ? "#fff" : "#8a8a8a",
                }}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.primary }} />
                {s.name}
              </button>
            ))}
          </div>
          <p className="mt-3 text-center text-[10px] font-bold uppercase tracking-[0.3em] text-gray-600">
            {tL(lang, "El mismo motor — tu marca", "The same engine — your brand")}
          </p>
        </div>
      </section>

      {/* ===================== VALOR ===================== */}
      <section className="max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
        {(es
          ? [
              { icon: <Globe size={20} />, t: "Tu dominio", d: "tunombre.umbral.network al instante, o tu propio dominio." },
              { icon: <Palette size={20} />, t: "Tu marca", d: "Logo, nombre y colores propios en toda la interfaz." },
              { icon: <Users size={20} />, t: "Tus comunidades", d: "Solo las tuyas. Tus miembros no ven a nadie más." },
              { icon: <Zap size={20} />, t: "El mismo motor", d: "IA, pagos, búnker cifrado y energía — ya incluidos." },
            ]
          : [
              { icon: <Globe size={20} />, t: "Your domain", d: "yourname.umbral.network instantly, or your own domain." },
              { icon: <Palette size={20} />, t: "Your brand", d: "Your logo, name and colors across the whole interface." },
              { icon: <Users size={20} />, t: "Your communities", d: "Only yours. Your members see no one else." },
              { icon: <Zap size={20} />, t: "The same engine", d: "AI, payments, encrypted vault and energy — included." },
            ]
        ).map((f, i) => (
          <div key={i} className="bg-[#0a0a0a] border border-white/5 rounded-[28px] p-7 hover:border-blue-500/30 transition-colors">
            <div className="text-blue-500 mb-4">{f.icon}</div>
            <h3 className="text-lg font-black uppercase italic tracking-tight text-white mb-1.5">{f.t}</h3>
            <p className="text-sm text-gray-400 leading-relaxed">{f.d}</p>
          </div>
        ))}
      </section>

      {/* ===================== PRICING ===================== */}
      <section className="max-w-3xl mx-auto px-6 py-10">
        <div className="rounded-[32px] border border-emerald-500/20 bg-gradient-to-b from-emerald-500/[0.04] to-transparent p-8 flex flex-col md:flex-row items-center gap-6">
          <div className="flex-1 text-center md:text-left">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-400 mb-1">
              {tL(lang, "Gratis crear + aprender · de pago tener marca propia", "Free to create + learn · paid to own your brand")}
            </p>
            <div className="flex items-baseline gap-2 justify-center md:justify-start">
              <span className="text-5xl font-[1000] italic text-white">$49</span>
              <span className="text-sm text-gray-500 font-bold uppercase tracking-widest">{tL(lang, "/ 30 días", "/ 30 days")}</span>
            </div>
          </div>
          <button onClick={scrollToForm} className="bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs px-8 py-4 rounded-2xl transition-all active:scale-95 shrink-0">
            {tL(lang, "Montar mi plataforma", "Build my platform")}
          </button>
        </div>
      </section>

      {/* ===================== CREAR (form / estado) ===================== */}
      <section id="crear" className="max-w-2xl mx-auto px-6 py-14 scroll-mt-24">
        {isLoading || checking ? (
          <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>
        ) : !user ? (
          <div className="text-center bg-[#0a0a0a] border border-blue-500/20 rounded-[32px] p-10">
            <h2 className="text-2xl font-black italic uppercase tracking-tight text-white mb-3">{tL(lang, "Crea tu cuenta para empezar", "Create your account to start")}</h2>
            <p className="text-gray-400 mb-6">{tL(lang, "Ser creador es gratis. El white-label se activa cuando quieras.", "Being a creator is free. White-label activates whenever you want.")}</p>
            <a href="/register?redirect=/white-label" className="inline-block bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs px-10 py-4 rounded-2xl">{tL(lang, "Crear cuenta", "Create account")}</a>
          </div>
        ) : tenant ? (
          <div className="bg-[#0a0a0a] border border-blue-500/20 rounded-[32px] p-8 space-y-5">
            <div className="flex items-center gap-3">
              {tenant.logo_url ? (
                <img src={tenant.logo_url} alt={tenant.name} className="h-9 max-w-[120px] object-contain" />
              ) : (
                <div className="h-9 w-9 rounded-lg grid place-items-center text-white font-black" style={{ background: tenant.brand_primary }}>{(tenant.name || "U").charAt(0)}</div>
              )}
              <h2 className="text-2xl font-black italic uppercase tracking-tight text-white">{tenant.name}</h2>
              {activeTenant && <span className="ml-auto flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full"><Check size={12} /> {tL(lang, "Activo", "Active")}</span>}
            </div>
            <div className="text-sm text-gray-400 font-mono">{tL(lang, "Tu subdominio", "Your subdomain")}: <span className="text-blue-400">{tenant.slug}.umbral.network</span></div>
            {activeTenant && (
              tenant.domain_status === "ready" ? (
                <a href={`https://${tenant.slug}.umbral.network`} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-bold text-emerald-300 underline">
                  {tL(lang, "Abrir mi plataforma ↗", "Open my platform ↗")}
                </a>
              ) : (
                <div className="rounded-2xl border border-amber-300/25 bg-amber-400/5 p-3 text-[13px] text-amber-100 flex flex-wrap items-center gap-3">
                  <span className="flex-1 min-w-[200px]">
                    {tL(lang, "Tu dominio se está preparando. Si en unos minutos no abre, toca Reintentar.", "Your domain is being set up. If it doesn't open in a few minutes, tap Try again.")}
                  </span>
                  <button type="button" onClick={retryDomain} disabled={domainBusy} className="px-4 py-2 rounded-full bg-amber-300/20 font-bold disabled:opacity-50">
                    {domainBusy ? tL(lang, "Creando…", "Creating…") : tL(lang, "Reintentar", "Try again")}
                  </button>
                </div>
              )
            )}
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg border border-white/10" style={{ background: tenant.brand_primary }} />
              <span className="w-8 h-8 rounded-lg border border-white/10" style={{ background: tenant.brand_accent }} />
              <button onClick={() => setEditing((v) => !v)} className="ml-auto text-[10px] font-black uppercase tracking-widest text-blue-400 hover:text-white transition-colors">
                {editing ? (tL(lang, "Cerrar", "Close")) : (tL(lang, "✎ Editar marca", "✎ Edit brand"))}
              </button>
            </div>

            {editing && (
              <div className="space-y-4 border-t border-white/5 pt-5">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{tL(lang, "Nombre de marca", "Brand name")}</label>
                  <input value={eName} onChange={(e) => setEName(e.target.value)} className="mt-2 w-full bg-black border border-white/10 rounded-2xl p-3 text-sm text-gray-200 focus:border-blue-500/50 outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{tL(lang, "Color de marca", "Brand color")}</label>
                    <div className="mt-2 flex items-center gap-3 bg-black border border-white/10 rounded-2xl p-2">
                      <input type="color" value={ePrimary} onChange={(e) => setEPrimary(e.target.value)} className="w-9 h-9 rounded-lg bg-transparent border-0 cursor-pointer" />
                      <span className="text-xs text-gray-400 font-mono uppercase">{ePrimary}</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{tL(lang, "Color de acción", "Action color")}</label>
                    <div className="mt-2 flex items-center gap-3 bg-black border border-white/10 rounded-2xl p-2">
                      <input type="color" value={eAccent} onChange={(e) => setEAccent(e.target.value)} className="w-9 h-9 rounded-lg bg-transparent border-0 cursor-pointer" />
                      <span className="text-xs text-gray-400 font-mono uppercase">{eAccent}</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{tL(lang, "Tu logo", "Your logo")}</label>
                  <div className="mt-2">
                    <BrandLogoUploader lang={lang} logoUrl={tenant.logo_url || null} name={eName || tenant.name} color={ePrimary} onChange={(t) => t && setTenant(t)} />
                  </div>
                </div>
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input type="checkbox" checked={eShowName} onChange={(e) => setEShowName(e.target.checked)} className="w-4 h-4 accent-emerald-500" />
                  <span className="text-xs font-bold text-gray-300">{tL(lang, "Mostrar el nombre al lado del logo (desmárcalo si tu logo ya trae el nombre)", "Show the name next to the logo (uncheck it if your logo already includes the name)")}</span>
                </label>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{tL(lang, "Frase de tu portada", "Your home page tagline")}</label>
                  <input value={eTagline} onChange={(e) => setETagline(e.target.value.slice(0, 140))} placeholder={tL(lang, "Aprende trading con una comunidad que sí opera", "Learn trading with a community that actually trades")} className="mt-2 w-full bg-black border border-white/10 rounded-2xl p-3 text-sm text-gray-200 focus:border-blue-500/50 outline-none" />
                </div>
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input type="checkbox" checked={eNucleo} onChange={(e) => setENucleo(e.target.checked)} className="w-4 h-4 accent-emerald-500" />
                  <span className="text-xs font-bold text-gray-300">{tL(lang, "Fondo de núcleo animado", "Animated core background")}</span>
                </label>
                <button onClick={saveEdits} disabled={saving2} className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-black uppercase tracking-widest text-xs px-8 py-3.5 rounded-2xl transition-all active:scale-95">
                  {saving2 ? (tL(lang, "Guardando…", "Saving…")) : (tL(lang, "Guardar cambios", "Save changes"))}
                </button>
              </div>
            )}

            {activeTenant ? (
              <p className="text-[11px] text-gray-500 uppercase tracking-widest">{tL(lang, "Plan white-label activo.", "White-label plan active.")}{tenant.plan_expires_at && <> {tL(lang, "Vence", "Renews")}: {new Date(tenant.plan_expires_at).toLocaleDateString()}</>}</p>
            ) : (
              <button onClick={() => goActivate(tenant.id)} className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs px-8 py-4 rounded-2xl">{tL(lang, "Activar — $49 / 30 días", "Activate — $49 / 30 days")}</button>
            )}
          </div>
        ) : (
          <div className="bg-[#0a0a0a] border border-blue-500/20 rounded-[32px] p-8 space-y-6">
            <h2 className="text-2xl font-black italic uppercase tracking-tight text-white">{tL(lang, "Arma tu plataforma", "Build your platform")}</h2>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{tL(lang, "Nombre de tu marca", "Your brand name")}</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={tL(lang, "Academia Alfa", "Alpha Academy")} className="mt-2 w-full bg-black border border-white/10 rounded-2xl p-4 text-sm text-gray-200 focus:border-blue-500/50 outline-none" />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">{tL(lang, "Tu enlace (subdominio)", "Your link (subdomain)")}</label>
              <div className="mt-2 flex items-center bg-black border border-white/10 rounded-2xl overflow-hidden focus-within:border-blue-500/50">
                <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} placeholder="academia-alfa" className="flex-1 bg-transparent p-4 text-sm text-gray-200 outline-none" />
                <span className="px-4 text-xs text-gray-500 font-mono">.umbral.network</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-blue-400 flex items-center gap-1"><Palette size={12} /> {tL(lang, "Color de marca", "Brand color")}</label>
                <div className="mt-2 flex items-center gap-3 bg-black border border-white/10 rounded-2xl p-2">
                  <input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} className="w-10 h-10 rounded-lg bg-transparent border-0 cursor-pointer" />
                  <span className="text-xs text-gray-400 font-mono uppercase">{primary}</span>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-blue-400 flex items-center gap-1"><Palette size={12} /> {tL(lang, "Color de acción", "Action color")}</label>
                <div className="mt-2 flex items-center gap-3 bg-black border border-white/10 rounded-2xl p-2">
                  <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-10 h-10 rounded-lg bg-transparent border-0 cursor-pointer" />
                  <span className="text-xs text-gray-400 font-mono uppercase">{accent}</span>
                </div>
              </div>
            </div>
            <p className="text-[12px] text-gray-500">{tL(lang, "Tu logo (PNG, JPG o SVG) lo subes después de crearla, en “Editar marca”.", "You upload your logo (PNG, JPG or SVG) after creating it, in “Edit brand”.")}</p>
            {err && <p className="text-[11px] text-red-400 font-bold uppercase tracking-widest">{err}</p>}
            <button onClick={createTenant} disabled={busy || !name || !slug} className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black font-black uppercase tracking-widest text-xs px-8 py-4 rounded-2xl transition-all active:scale-95">
              {busy ? (tL(lang, "Creando…", "Creating…")) : (tL(lang, "Crear y activar — $49 / 30 días", "Create & activate — $49 / 30 days"))}
            </button>
            <p className="text-center text-[9px] text-gray-600 uppercase tracking-[0.3em]">{tL(lang, "Primero creas tu plataforma, luego el pago la activa.", "First you create your platform, then payment activates it.")}</p>
          </div>
        )}
      </section>
    </main>
  );
}
