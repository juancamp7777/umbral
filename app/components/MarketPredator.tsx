"use client";
import { tL } from "@/lib/languages";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import { toast, Toaster } from "sonner";
import { Search, ShieldAlert, Zap, ExternalLink, Copy, Trash2, Clock } from "lucide-react";

export default function MarketPredator() {
  const { lang } = useLang();
  const es = lang === "es";
  const [leads, setLeads] = useState<any[]>([]);
  const [scanning, setScanning] = useState(false);

  // 1. CARGA ORDENADA Y SIN BASURA
  const fetchLeads = async () => {
    const { data, error } = await supabase
      .from("tactical_leads")
      .select("*")
      .neq("outreach_status", "PURGED") // 👈 Oculta los que ya borraste
      .order("created_at", { ascending: false }); // 👈 Los más recientes primero

    if (!error) setLeads(data || []);
  };

  const runRadar = async () => {
    setScanning(true);
    const toastId = toast.loading(tL(lang, "Sincronizando Matriz Multi-Vector...", "Syncing Multi-Vector Matrix..."));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error(tL(lang, "Firma no detectada. Inicia sesión.", "Signature not detected. Please log in."), { id: toastId });
        setScanning(false);
        return;
      }

      const res = await fetch("/api/v1/radar/harvest", {
        method: "POST",
        headers: { "Authorization": `Bearer ${session.access_token}` }
      });

      const data = await res.json();

      if (data.success) {
        toast.success(
          es
            ? `Operación exitosa: ${data.targets_captured} capturados de ${data.fresh_leads_analyzed} frescos.`
            : `Operation successful: ${data.targets_captured} captured out of ${data.fresh_leads_analyzed} fresh.`,
          { id: toastId },
        );
        fetchLeads();
      } else {
        throw new Error(data.error || (tL(lang, "Fallo en la señal", "Signal failure")));
      }
    } catch (err: any) {
      toast.error(`${tL(lang, "Error de protocolo", "Protocol error")}: ${err.message}`, { id: toastId });
    } finally {
      setScanning(false);
    }
  };

  const handleContact = async (lead: any) => {
    if (lead.bunker_brain_draft) {
      navigator.clipboard.writeText(lead.bunker_brain_draft);
      toast.info(tL(lang, "Mensaje copiado. Iniciando exfiltración...", "Message copied. Starting exfiltration..."), {
        icon: <Copy size={16} className="text-blue-500" />,
      });
    }

    try {
      await supabase
        .from("tactical_leads")
        .update({ outreach_status: "INFILTRATING" })
        .eq("id", lead.id);

      setLeads((prev) => prev.map((l) => l.id === lead.id ? { ...l, outreach_status: "INFILTRATING" } : l));
    } catch (err) {}

    setTimeout(() => { window.open(lead.target_handle, "_blank"); }, 1200);
  };

  // 🗑️ PROTOCOLO DE PURGA: Desaparece visualmente el lead y lo marca en la DB
  const handlePurge = async (leadId: string) => {
    try {
      setLeads((prev) => prev.filter((l) => l.id !== leadId)); // Eliminar de UI al instante

      // Hacemos "Soft Delete" para que Exa no lo vuelva a meter mañana
      await supabase
        .from("tactical_leads")
        .update({ outreach_status: "PURGED" })
        .eq("id", leadId);

      toast.success(tL(lang, "Objetivo purgado del radar.", "Target purged from the radar."));
    } catch (err) {
      console.error("Error al purgar:", err);
    }
  };

  useEffect(() => { fetchLeads(); }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-1000">
      <Toaster theme="dark" richColors position="top-right" />

      {/* --- PANEL DE MANDO --- */}
      <div className="bg-[#0a0a0a] border-2 border-blue-500/20 p-10 rounded-[50px] shadow-2xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(168,85,247,0.05)_1px,transparent_1px)] bg-[size:100%_4px] pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="text-center md:text-left">
            <h2 className="text-4xl font-[1000] italic text-white uppercase tracking-tighter flex items-center gap-4">
              <Search className={`w-8 h-8 ${scanning ? "animate-spin text-blue-500" : "text-gray-500"}`} />
              {tL(lang, "PREDADOR_DE_MERCADO", "MARKET_PREDATOR")}
            </h2>
            <p className="text-[10px] font-black text-blue-500 uppercase tracking-[0.5em] mt-2 italic">
              Umbral OS // {tL(lang, "Matriz Multi-Vector", "Multi-Vector Matrix")} v3.0
            </p>
          </div>

          <button
            onClick={runRadar} disabled={scanning}
            className={`px-12 py-6 rounded-[25px] font-[1000] uppercase tracking-[0.4em] text-[11px] transition-all duration-500 flex items-center gap-4 ${
              scanning ? "bg-white/5 text-gray-600 cursor-wait" : "bg-blue-600 text-white hover:bg-white hover:text-black shadow-[0_0_40px_rgba(147,51,234,0.4)] active:scale-95"
            }`}
          >
            {scanning
              ? (tL(lang, "RASTREANDO_SECTORES...", "SCANNING_SECTORS..."))
              : (tL(lang, "EJECUTAR_RADAR_ALPHA", "RUN_ALPHA_RADAR"))}
            <Zap className={scanning ? "animate-pulse" : ""} size={16} />
          </button>
        </div>
      </div>

      {/* --- LISTA DE OBJETIVOS --- */}
      <div className="grid gap-6">
        {leads.length === 0 && !scanning ? (
          <div className="p-20 border-2 border-dashed border-white/5 rounded-[50px] text-center opacity-20 italic uppercase font-black text-xs tracking-[1em]">
            {tL(lang, "Bóveda de Objetivos Vacía", "Target Vault Empty")}
          </div>
        ) : (
          leads.map((lead) => (
            <div key={lead.id} className="bg-[#080808] border border-white/5 p-8 rounded-[40px] flex flex-col lg:flex-row justify-between items-center gap-8 group hover:border-blue-500/40 transition-all duration-500 shadow-xl">
              <div className="flex-1 space-y-3 w-full">
                <div className="flex flex-wrap items-center gap-4">
                  <span className={`px-4 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${
                      lead.authority_score > 0.8 ? "bg-emerald-500 text-black shadow-[0_0_15px_#10b981]" : "bg-blue-600 text-white"
                    }`}
                  >
                    {lead.source_platform} // SCORE: {Math.round(lead.authority_score * 100)}
                  </span>

                  {lead.authority_score > 0.9 && <ShieldAlert className="text-emerald-500 w-4 h-4 animate-pulse" />}

                  {/* 🕒 RELOJ Y FECHA DE CAPTURA */}
                  {lead.created_at && (
                    <div className="flex items-center gap-1 text-gray-500 text-[10px] font-mono bg-white/5 px-2 py-1 rounded-md">
                      <Clock size={12} />
                      {new Date(lead.created_at).toLocaleString(tL(lang, "es-ES", "en-US"), { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </div>
                  )}
                </div>

                <h4 className="text-xl font-black text-white italic truncate max-w-lg" title={lead.target_handle}>
                  {lead.target_handle}
                </h4>

                <div className="bg-black/60 p-4 rounded-2xl border border-white/5 italic">
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest leading-relaxed">
                    <span className="text-blue-500 mr-2">{tL(lang, "Detectado:", "Detected:")}</span>"{lead.detected_friction}"
                  </p>
                </div>

                <div className="bg-blue-600/5 p-4 rounded-2xl border border-blue-500/10 mt-3 group-hover:border-blue-500/30 transition-all">
                  <p className="text-[9px] font-black text-blue-500 uppercase tracking-[0.3em] mb-2 italic">
                    {tL(lang, "🤖 Draft Generado por Gemini:", "🤖 Draft Generated by Gemini:")}
                  </p>
                  <p className="text-[11px] text-gray-300 leading-relaxed font-mono selection:bg-blue-500/40">
                    {lead.bunker_brain_draft || (tL(lang, "Esperando respuesta...", "Awaiting response..."))}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap lg:flex-nowrap gap-3 w-full lg:w-auto mt-4 lg:mt-0">
                <button
                  onClick={() => handleContact(lead)}
                  className={`flex-1 lg:flex-none px-6 py-5 rounded-2xl font-[1000] text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-3 shadow-xl ${
                    lead.outreach_status === "INFILTRATING" ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" : "bg-white text-black hover:bg-blue-600 hover:text-white"
                  }`}
                >
                  {lead.outreach_status === "INFILTRATING"
                    ? <><ShieldAlert size={14} /> {tL(lang, "INFILTRADO", "INFILTRATED")}</>
                    : <><Copy size={14} /> {tL(lang, "CONTACTAR", "CONTACT")}</>}
                </button>

                <a href={lead.target_handle} target="_blank" className="p-5 bg-white/5 border border-white/10 rounded-2xl text-gray-500 hover:text-blue-500 hover:border-blue-500/50 transition-all">
                  <ExternalLink size={18} />
                </a>

                {/* 🗑️ BOTÓN DE PURGA */}
                <button
                  onClick={() => handlePurge(lead.id)}
                  className="p-5 bg-red-500/5 border border-red-500/20 rounded-2xl text-red-500 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center group"
                  title={tL(lang, "Purgar objetivo", "Purge target")}
                >
                  <Trash2 size={18} className="group-hover:scale-110 transition-transform" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
