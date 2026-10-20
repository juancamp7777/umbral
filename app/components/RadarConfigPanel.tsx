"use client";
import { tL } from "@/lib/languages";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import { toast } from "sonner";
import { Settings, Save } from "lucide-react";
import { RADAR_LANGUAGES, DEFAULT_RADAR_PLATFORMS, cleanDomain } from "@/lib/radar";

const PLATFORM_OPTIONS = [
  { id: "reddit.com", label: "Reddit" },
  { id: "x.com", label: "X / Twitter" },
  { id: "linkedin.com", label: "LinkedIn" },
  { id: "bsky.app", label: "Bluesky" },
  { id: "news.ycombinator.com", label: "Hacker News" },
  { id: "indiehackers.com", label: "Indie Hackers" },
  { id: "quora.com", label: "Quora" },
  { id: "mastodon.social", label: "Mastodon" },
  { id: "youtube.com", label: "YouTube" },
  { id: "tiktok.com", label: "TikTok" },
  { id: "facebook.com", label: "Facebook" },
];

export default function RadarConfigPanel() {
  const { user } = useAuth();
  const { lang } = useLang();
  const es = lang === "es";
  const [keywords, setKeywords] = useState("");
  const [offer, setOffer] = useState("");
  const [showMore, setShowMore] = useState(false);
  const [newSite, setNewSite] = useState("");
  const [mode, setMode] = useState<"need" | "competitor" | "both">("need");
  const [platforms, setPlatforms] = useState<string[]>(DEFAULT_RADAR_PLATFORMS);
  const [language, setLanguage] = useState("auto");
  const [searchLangs, setSearchLangs] = useState<string[]>(["es", "en"]);
  const [freshness, setFreshness] = useState(14);
  const [tone, setTone] = useState("");
  const [perRun, setPerRun] = useState(10);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      const { data } = await supabase
        .from("radar_config")
        .select("*")
        .eq("owner_id", user.id)
        .maybeSingle();
      if (data) {
        setKeywords((data.keywords || []).join("\n"));
        setOffer(data.offer || "");
        if (data.mode === "competitor" || data.mode === "both" || data.mode === "need") setMode(data.mode);
        if (data.platforms?.length) setPlatforms(data.platforms);
        setLanguage(data.language || "auto");
        if (Array.isArray(data.search_languages) && data.search_languages.length) setSearchLangs(data.search_languages);
        if (data.freshness_days) setFreshness(data.freshness_days);
        setTone(data.tone || "");
        setPerRun(data.per_run_limit || 10);
      }
      setLoading(false);
    })();
  }, [user?.id]);

  const toggleLang = (code: string) =>
    setSearchLangs((p) => (p.includes(code) ? (p.length > 1 ? p.filter((x) => x !== code) : p) : [...p, code]));

  const togglePlatform = (id: string) =>
    setPlatforms((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const save = async () => {
    if (!user?.id) return;
    setSaving(true);
    const kwArray = keywords.split("\n").map((k) => k.trim()).filter(Boolean);
    const { error } = await supabase.from("radar_config").upsert(
      {
        owner_id: user.id,
        keywords: kwArray,
        offer: offer.trim().slice(0, 600),
        mode,
        platforms,
        language,
        search_languages: searchLangs,
        freshness_days: freshness,
        tone,
        per_run_limit: Math.min(Math.max(perRun, 1), 15),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "owner_id" },
    );
    setSaving(false);
    if (error) toast.error(tL(lang, "No se pudo guardar. Inténtalo de nuevo.", "Couldn't save. Try again."));
    else toast.success(tL(lang, "Radar configurado.", "Radar configured."));
  };

  if (loading)
    return (
      <div className="p-8 text-center text-sm text-gray-500 animate-pulse">
        {tL(lang, "Cargando configuración…", "Loading configuration…")}
      </div>
    );

  const label = "text-[13px] font-medium text-gray-300";
  const chip = (on: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition ${on ? "border-blue-500 bg-blue-600 text-white" : "border-white/10 text-gray-400 hover:text-white"}`;
  const field = "mt-2 w-full rounded-xl border border-white/10 bg-black/60 p-3 text-sm text-gray-100 outline-none focus:border-blue-500/50";

  return (
    <div className="space-y-6 rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 md:p-8">
      <div className="flex items-center gap-3">
        <Settings className="h-5 w-5 text-blue-400" />
        <h3 className="font-display text-xl font-bold text-white">{tL(lang, "Configura tu radar", "Configure your radar")}</h3>
      </div>

      <div>
        <label className={label}>{tL(lang, "¿Qué ofreces? (sirve para cualquier tema)", "What do you offer? (works for any topic)")}</label>
        <textarea
          value={offer}
          onChange={(e) => setOffer(e.target.value)}
          rows={3}
          placeholder={
            es
              ? "Ej: Clases de inglés online para profesionales · Coaching de nutrición para mamás · Curso de fotografía con el celular"
              : "Ex: Online English classes for professionals · Nutrition coaching for moms · Phone photography course"
          }
          className={field}
        />
      </div>

      <div>
        <label className={label}>{tL(lang, "¿A quién quieres encontrar?", "Who do you want to find?")}</label>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {([
            ["need", "Gente que necesita lo que ofreces", "People who need what you offer"],
            ["competitor", "Gente que se queja de otra marca o busca alternativa", "People complaining about another brand or seeking an alternative"],
            ["both", "Las dos cosas", "Both"],
          ] as const).map(([k, esL, enL]) => (
            <button
              key={k}
              type="button"
              onClick={() => setMode(k)}
              className={`rounded-xl border px-4 py-3 text-left text-[13px] transition ${mode === k ? "border-blue-500 bg-blue-600/15 text-white" : "border-white/10 text-gray-400 hover:text-white"}`}
            >
              {tL(lang, esL, enL)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={label}>{tL(lang, "Frases o marcas extra para afinar (opcional, una por línea)", "Extra phrases or brands to refine (optional, one per line)")}</label>
        <textarea
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
          rows={5}
          placeholder={
            es
              ? "no encuentro profesor de inglés\nalternativa a Duolingo\nquiero aprender inglés para el trabajo"
              : "can't find an English teacher\nalternative to Duolingo\nneed English for work"
          }
          className={field}
        />
        <p className="mt-1 text-[12px] text-gray-500">
          {tL(lang, "Escríbelas en tu idioma: el radar las traduce y las busca como las escribiría una persona.", "Write them in your language: the radar translates them and searches the way a person would write them.")}
        </p>
      </div>

      <div>
        <label className={label}>{tL(lang, "Idiomas donde buscar (todo el mundo)", "Languages to search (worldwide)")}</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {RADAR_LANGUAGES.map((l) => (
            <button key={l.code} type="button" onClick={() => toggleLang(l.code)} className={chip(searchLangs.includes(l.code))}>
              {tL(lang, l.es, l.en)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={label}>{tL(lang, "Dónde buscar", "Where to search")}</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {PLATFORM_OPTIONS.map((p) => (
            <button key={p.id} type="button" onClick={() => togglePlatform(p.id)} className={chip(platforms.includes(p.id))}>
              {p.label}
            </button>
          ))}
          {platforms
            .filter((d) => !PLATFORM_OPTIONS.some((o) => o.id === d))
            .map((d) => (
              <span key={d} className="flex items-center gap-1.5 rounded-full border border-blue-500 bg-blue-600 py-1.5 pl-3.5 pr-2 text-[13px] font-medium text-white">
                {d}
                <button
                  type="button"
                  onClick={() => togglePlatform(d)}
                  aria-label={tL(lang, "Quitar {s}", "Remove {s}").replace("{s}", d)}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-white/70 hover:bg-white/20 hover:text-white"
                >
                  ×
                </button>
              </span>
            ))}
          <button type="button" onClick={() => setShowMore((v) => !v)} className="rounded-full border border-dashed border-white/20 px-3.5 py-1.5 text-[13px] font-medium text-gray-300 hover:border-white/40 hover:text-white">
            + {tL(lang, "Más opciones", "More options")}
          </button>
        </div>
        {showMore && (
          <form
            className="mt-3 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const d = cleanDomain(newSite);
              if (!d) {
                toast.error(tL(lang, "Escribe una dirección válida, por ejemplo foro.ejemplo.com", "Type a valid address, for example forum.example.com"));
                return;
              }
              if (platforms.length >= 20) {
                toast.error(tL(lang, "Máximo 20 fuentes.", "Up to 20 sources."));
                return;
              }
              if (!platforms.includes(d)) setPlatforms((p) => [...p, d]);
              setNewSite("");
              toast.success(tL(lang, "Fuente agregada. Recuerda guardar.", "Source added. Remember to save."));
            }}
          >
            <input
              value={newSite}
              onChange={(e) => setNewSite(e.target.value)}
              placeholder={tL(lang, "Cualquier foro o comunidad, ej: forocoches.com", "Any forum or community, e.g. forum.example.com")}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/60 px-3 py-2.5 text-sm text-gray-100 outline-none focus:border-blue-500/50"
            />
            <button type="submit" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-gray-200">
              {tL(lang, "Agregar", "Add")}
            </button>
            <p className="w-full text-[12px] text-gray-500">
              {tL(lang, "El radar buscará conversaciones públicas recientes en ese sitio. Si es un sitio cerrado o con inicio de sesión, no podrá entrar.", "The radar will look for recent public conversations on that site. If it's private or needs a login, it can't get in.")}
            </p>
          </form>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className={label}>{tL(lang, "Solo publicaciones de los últimos", "Only posts from the last")}</label>
          <select value={freshness} onChange={(e) => setFreshness(Number(e.target.value))} className={field}>
            {[3, 7, 14, 30].map((d) => (
              <option key={d} value={d}>
                {tL(lang, "{n} días", "{n} days").replace("{n}", String(d))}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>{tL(lang, "Idioma del mensaje", "Message language")}</label>
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={field}>
            <option value="auto">{tL(lang, "El mismo de la publicación", "Same as the post")}</option>
            {RADAR_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {tL(lang, l.es, l.en)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>{tL(lang, "Clientes por búsqueda (1–15)", "Prospects per search (1–15)")}</label>
          <input type="number" min={1} max={15} value={perRun} onChange={(e) => setPerRun(parseInt(e.target.value) || 10)} className={field} />
        </div>
      </div>

      <div>
        <label className={label}>{tL(lang, "Estilo de tus mensajes (opcional)", "Style of your messages (optional)")}</label>
        <textarea
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          rows={2}
          placeholder={es ? "Cercano, directo, sin sonar a vendedor. Preséntate como fundador." : "Warm, direct, without sounding salesy. Introduce yourself as the founder."}
          className={field}
        />
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-black transition hover:bg-emerald-400 disabled:opacity-50"
      >
        <Save size={16} /> {saving ? tL(lang, "Guardando…", "Saving…") : tL(lang, "Guardar configuración", "Save configuration")}
      </button>
    </div>
  );
}
