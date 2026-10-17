"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function BunkerBrain({ creatorId, lang }: any) {
  const [syncing, setSyncing] = useState(false);
  const [knowledgeList, setKnowledgeList] = useState<any[]>([]);
  const [linkInput, setLinkInput] = useState("");

  useEffect(() => {
    loadKnowledge();
  }, [creatorId]);

  const loadKnowledge = async () => {
    const { data } = await supabase
      .from("bunker_knowledge")
      .select("*")
      .eq("creator_id", creatorId)
      .order("created_at", { ascending: false });
    setKnowledgeList(data || []);
  };

  const handleLinkSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkInput.trim()) return;

    setSyncing(true);

    try {
      // 1. Llamada a tu nueva API de Ingesta de Enlaces
      const response = await fetch("/api/ingest-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: linkInput,
          creator_id: creatorId,
          lang: lang,
        }),
      });

      if (response.ok) {
        setLinkInput("");
        await loadKnowledge();
        alert(
          lang === "es"
            ? "VÍNCULO SEMÁNTICO ESTABLECIDO"
            : "SEMANTIC LINK ESTABLISHED",
        );
      } else {
        throw new Error("Fallo en sincronización");
      }
    } catch (error) {
      console.error("Error de Ingesta:", error);
      alert(
        lang === "es"
          ? "ERROR EN EL PROTOCOLO DE ENLACE"
          : "LINK PROTOCOL ERROR",
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <section className="bg-[#080808] border border-purple-500/20 p-10 rounded-[40px] mt-12 relative overflow-hidden">
      <div className="absolute top-0 right-0 p-8 opacity-10">
        <span className="text-6xl">🧠</span>
      </div>

      <header className="mb-10 text-left">
        <h3 className="text-2xl font-[1000] italic uppercase tracking-tighter text-white">
          {lang === "es" ? "Cerebro del Búnker" : "Bunker Brain"}
        </h3>
        <p className="text-[9px] font-black text-purple-500 uppercase tracking-[0.4em] italic">
          {lang === "es"
            ? "Nivel 2: Inyección de Sabiduría Externa"
            : "Level 2: External Wisdom Injection"}
        </p>
      </header>

      {/* ZONA DE VINCULACIÓN (INPUT PROFESIONAL) */}
      <form onSubmit={handleLinkSync} className="space-y-4">
        <div className="relative group">
          <input
            type="url"
            value={linkInput}
            onChange={(e) => setLinkInput(e.target.value)}
            placeholder={
              lang === "es"
                ? "PEGAR ENLACE DE SABIDURÍA (DOCS, ARTÍCULOS, WEB)..."
                : "PASTE WISDOM LINK (DOCS, ARTICLES, WEB)..."
            }
            className="w-full bg-black border border-purple-500/20 p-6 rounded-3xl text-xs text-white outline-none focus:border-purple-500 transition-all italic pr-32 shadow-inner"
            required
          />
          <button
            type="submit"
            disabled={syncing}
            className="absolute right-3 top-3 bottom-3 px-6 bg-purple-600 hover:bg-white hover:text-black text-white rounded-2xl font-black text-[9px] uppercase tracking-widest transition-all disabled:opacity-50"
          >
            {syncing
              ? lang === "es"
                ? "SINCRONIZANDO..."
                : "SYNCING..."
              : lang === "es"
                ? "VINCULAR"
                : "LINK"}
          </button>
        </div>
      </form>

      {/* LISTA DE CONOCIMIENTO VINCULADO */}
      <div className="mt-10 space-y-4">
        <p className="text-[7px] font-black text-gray-600 uppercase tracking-[0.3em] mb-2 ml-2 italic">
          {lang === "es"
            ? "--- ÍNDICE DE SABIDURÍA ACTIVA ---"
            : "--- ACTIVE WISDOM INDEX ---"}
        </p>
        {knowledgeList.length === 0 ? (
          <div className="p-8 border border-dashed border-white/5 rounded-3xl text-center opacity-30 italic text-[9px] uppercase tracking-widest">
            {lang === "es" ? "Sin señales vinculadas" : "No linked signals"}
          </div>
        ) : (
          knowledgeList.map((k) => (
            <div
              key={k.id}
              className="flex justify-between items-center p-4 bg-white/5 rounded-2xl border border-white/5 group hover:border-purple-500/30 transition-all"
            >
              <div className="flex flex-col">
                <span className="text-[9px] font-bold text-gray-300 italic uppercase tracking-widest truncate max-w-[250px]">
                  {k.file_name || k.file_url}
                </span>
                <span className="text-[6px] font-black text-gray-600 uppercase tracking-[0.2em] mt-1">
                  {new Date(k.created_at).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" />
                <span className="text-[8px] font-black text-purple-500 uppercase italic">
                  Status: Synced
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
