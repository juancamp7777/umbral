"use client";
import { tL } from "@/lib/languages";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import { toast } from "sonner";
import { Settings, Save } from "lucide-react";

const PLATFORM_OPTIONS = [
  { id: "youtube.com", label: "YouTube" },
  { id: "linkedin.com", label: "LinkedIn" },
  { id: "reddit.com", label: "Reddit" },
  { id: "x.com", label: "X / Twitter" },
  { id: "tiktok.com", label: "TikTok" },
  { id: "facebook.com", label: "Facebook" },
  { id: "quora.com", label: "Quora" },
];

export default function RadarConfigPanel() {
  const { user } = useAuth();
  const { lang } = useLang();
  const es = lang === "es";
  const [keywords, setKeywords] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([
    "youtube.com", "linkedin.com", "reddit.com", "x.com",
  ]);
  const [language, setLanguage] = useState("es");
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
        if (data.platforms?.length) setPlatforms(data.platforms);
        setLanguage(data.language || "es");
        setTone(data.tone || "");
        setPerRun(data.per_run_limit || 10);
      }
      setLoading(false);
    })();
  }, [user?.id]);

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
        platforms,
        language,
        tone,
        per_run_limit: Math.min(Math.max(perRun, 1), 15),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "owner_id" },
    );
    setSaving(false);
    if (error) toast.error((tL(lang, "No se pudo guardar: ", "Could not save: ")) + error.message);
    else toast.success(tL(lang, "Radar configurado.", "Radar configured."));
  };

  if (loading)
    return (
      <div className="p-8 text-center text-gray-600 text-xs uppercase tracking-widest animate-pulse">
        {tL(lang, "Cargando configuración…", "Loading configuration…")}
      </div>
    );

  return (
    <div className="bg-[#0a0a0a] border border-blue-500/20 rounded-[40px] p-8 md:p-10 space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-5 h-5 text-blue-500" />
        <h3 className="text-lg font-black uppercase italic tracking-tight text-white">
          {tL(lang, "Configura tu radar", "Configure your radar")}
        </h3>
      </div>

      <div>
        <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">
          {tL(lang, "Palabras clave / señales (una por línea)", "Keywords / signals (one per line)")}
        </label>
        <textarea
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
          rows={5}
          placeholder={
            es
              ? "alternativa a skool\nharto de las comisiones de hotmart\nbuscando CRM para coaches"
              : "alternative to skool\nfed up with hotmart fees\nlooking for a CRM for coaches"
          }
          className="mt-2 w-full bg-black border border-white/10 rounded-2xl p-4 text-sm text-gray-200 focus:border-blue-500/50 outline-none font-mono"
        />
      </div>

      <div>
        <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">
          {tL(lang, "Plataformas", "Platforms")}
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {PLATFORM_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => togglePlatform(p.id)}
              className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${
                platforms.includes(p.id)
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "bg-white/5 border-white/10 text-gray-500 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">
            {tL(lang, "Idioma del mensaje", "Message language")}
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="mt-2 w-full bg-black border border-white/10 rounded-2xl p-3 text-sm text-gray-200 focus:border-blue-500/50 outline-none"
          >
            <option value="es">{tL(lang, "Español", "Spanish")}</option>
            <option value="en">{tL(lang, "Inglés", "English")}</option>
          </select>
        </div>
        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">
            {tL(lang, "Leads por corrida (1–15)", "Leads per run (1–15)")}
          </label>
          <input
            type="number"
            min={1}
            max={15}
            value={perRun}
            onChange={(e) => setPerRun(parseInt(e.target.value) || 10)}
            className="mt-2 w-full bg-black border border-white/10 rounded-2xl p-3 text-sm text-gray-200 focus:border-blue-500/50 outline-none"
          />
        </div>
      </div>

      <div>
        <label className="text-[10px] font-black uppercase tracking-widest text-blue-400">
          {tL(lang, "Tono / instrucciones del mensaje (opcional)", "Message tone / instructions (optional)")}
        </label>
        <textarea
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          rows={2}
          placeholder={
            es
              ? "Cercano, directo, sin sonar a vendedor. Preséntate como fundador."
              : "Warm, direct, without sounding salesy. Introduce yourself as the founder."
          }
          className="mt-2 w-full bg-black border border-white/10 rounded-2xl p-4 text-sm text-gray-200 focus:border-blue-500/50 outline-none"
        />
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="flex items-center gap-3 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs px-8 py-4 rounded-2xl transition-all active:scale-95 disabled:opacity-50"
      >
        <Save size={16} /> {saving ? (tL(lang, "Guardando…", "Saving…")) : (tL(lang, "Guardar configuración", "Save configuration"))}
      </button>
    </div>
  );
}
