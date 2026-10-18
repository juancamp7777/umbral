"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";

export default function DevHubPage() {
  const { user } = useAuth();
  const { t } = useLang();
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<any[]>([]);

  useEffect(() => {
    fetchSuggestions();
  }, []);

  async function fetchSuggestions() {
    const { data } = await supabase
      .from("dev_suggestions")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setSuggestions(data);
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return alert("Debes iniciar sesión");
    setLoading(true);

    const formData = new FormData(e.currentTarget);

    // 🛡️ ENVIANDO A LA ADUANA DE DESARROLLO
    const response = await fetch("/api/v1/dev-suggestions", {
      method: "POST",
      body: JSON.stringify({
        user_id: user.id,
        title: formData.get("title"),
        description: formData.get("description"),
        code_snippet: formData.get("code"),
      }),
    });

    if (response.ok) {
      e.currentTarget.reset();
      fetchSuggestions();
    } else {
      alert("Protocol Error: Code validation failed.");
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-transparent text-white p-8 md:p-20">
      <header className="max-w-4xl mx-auto mb-16 border-l-4 border-emerald-500 pl-6">
        <h1 className="text-4xl font-black uppercase italic tracking-tighter">
          {t.devHubTitle}
        </h1>
        <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-2">
          {t.devHubSub}
        </p>
      </header>

      <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* FORMULARIO */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 bg-[#0a0a0a] p-8 rounded-[40px] border border-white/5 shadow-2xl h-fit"
        >
          <div>
            <label className="text-[10px] font-black uppercase text-emerald-500 tracking-widest block mb-3">
              {t.devTitleLabel}
            </label>
            <input
              name="title"
              required
              className="w-full bg-black border border-white/10 rounded-2xl p-4 text-sm focus:border-emerald-500 outline-none transition-all"
            />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase text-emerald-500 tracking-widest block mb-3">
              {t.devDescLabel}
            </label>
            <textarea
              name="description"
              required
              rows={4}
              className="w-full bg-black border border-white/10 rounded-2xl p-4 text-sm focus:border-emerald-500 outline-none transition-all"
            />
          </div>
          <div>
            <label className="text-[10px] font-black uppercase text-emerald-500 tracking-widest block mb-3">
              {t.devCodeLabel}
            </label>
            <textarea
              name="code"
              rows={4}
              className="w-full bg-black border border-white/10 rounded-2xl p-4 text-xs font-mono text-emerald-400 focus:border-emerald-500 outline-none transition-all"
              placeholder="console.log('Idea...');"
            />
          </div>
          <button
            disabled={loading}
            className="w-full py-5 bg-emerald-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.3em] hover:bg-white hover:text-black transition-all"
          >
            {loading ? "..." : t.devBtnSend}
          </button>
        </form>

        {/* LISTA DE IDEAS (FEED) */}
        <div className="space-y-6">
          {suggestions.map((s) => (
            <div
              key={s.id}
              className="bg-white/5 border border-white/5 p-6 rounded-[30px] hover:border-emerald-500/30 transition-all"
            >
              <div className="flex justify-between items-start mb-3">
                <span className="text-[8px] font-black bg-emerald-500/10 text-emerald-500 px-2 py-1 rounded-full uppercase">
                  {s.status}
                </span>
                <span className="text-[9px] text-gray-600 font-bold">
                  ▲ {s.votes}
                </span>
              </div>
              <h3 className="text-lg font-black uppercase italic leading-tight">
                {s.title}
              </h3>
              <p className="text-gray-400 text-xs mt-3 line-clamp-3">
                {s.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
