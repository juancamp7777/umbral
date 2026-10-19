"use client";
import { tL } from "@/lib/languages";
import { authJsonHeaders } from "@/lib/auth-fetch";
import { useState } from "react";
import { PaywallModal } from "./PaywallModal";
import { useWallet } from "@/context/WalletContext";

// 🧠 INYECCIÓN DE PROPS: Ahora aceptamos posts, lang, userHistory y userEnergy
export default function HiveMindOracle({
  posts,
  lang,
  userHistory,
  userEnergy,
}: {
  posts: any[];
  lang: string;
  userHistory?: any[];
  userEnergy?: number;
}) {
  const [analysis, setAnalysis] = useState<any>(null);
  // El Oráculo cobra créditos de IA (no energía): se muestran esos, de la billetera única.
  const wallet = useWallet();
  const [loading, setLoading] = useState(false);

  // 🟢 PEGAR AQUÍ:
  const [isPaywallOpen, setIsPaywallOpen] = useState(false);

  const syncWithHiveMind = async () => {
    if (posts.length === 0 && !userHistory) return;
    setLoading(true);

    // 👁️ TELEMETRÍA: Extraemos contexto de la red y del usuario
    const contextText = posts
      .slice(0, 10)
      .map((p) => p.content)
      .join(" | ");

    // Preparamos la huella del usuario para el Bunker Brain
    const userSignature = {
      energy: userEnergy || 0,
      recentActions:
        userHistory?.map((log) => log.description).join(", ") || "No logs",
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: await authJsonHeaders(),
        body: JSON.stringify({
          // 📡 ENLACE TOTAL: Enviamos contexto de red + contexto personal
          prompt: `HIVE_MIND_ANALYSIS: Analiza la red. Ecos actuales: ${contextText}. 
                   FIRMA_OPERADOR: Energía: ${userSignature.energy}. Historial: ${userSignature.recentActions}`,
          lang: lang,
          mode: "ORACLE", // 🟢 AGREGA ESTA LÍNEA AQUÍ
        }),
      });
      const data = await res.json();
      // --- 🟢 INICIO DE LA CONEXIÓN DEL PAYWALL ---
      if (data.needsRecharge) {
        setIsPaywallOpen(true); // Si no hay energía, disparamos el modal de PayPal
        setAnalysis(null); // Limpiamos cualquier texto viejo
      } else {
        setAnalysis(data.text); // Si hay energía, entregamos la sabiduría
        wallet.refresh(); // se usó 1 crédito de IA
      }
      // --- 🟢 FIN DE LA CONEXIÓN ---
    } catch (err) {
      console.error("Fallo en enlace neuronal:", err);
      setAnalysis(
        tL(lang, ">>> ERROR DE SINCRONIZACIÓN: FRECUENCIA INESTABLE.", ">>> SYNC ERROR: UNSTABLE FREQUENCY."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="md:col-span-2 bg-black border border-emerald-500/20 p-8 rounded-[40px] shadow-[0_0_50px_rgba(16,185,129,0.05)] relative overflow-hidden group">
      {/* Luz de fondo titilante */}
      <div
        className={`absolute -right-20 -top-20 w-64 h-64 bg-emerald-600/10 blur-[100px] transition-all duration-1000 ${loading ? "animate-pulse opacity-100" : "opacity-40"}`}
      />

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="text-emerald-500 font-[1000] italic uppercase tracking-[0.3em] text-sm">
              HIVE_MIND_ORACLE // v2.0
            </h3>
            <p className="text-[7px] text-gray-500 font-bold uppercase tracking-widest">
              {tL(lang, "Conciencia Colectiva + Percepción de Operador", "Collective Consciousness + Operator Perception")}
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* 🧠 Créditos de IA (cada consulta usa 1) */}
            <div
              className="text-[10px] font-bold text-emerald-400/80 bg-emerald-500/5 px-3 py-1 rounded-full border border-emerald-500/10 tabular-nums"
              title={tL(lang, "Créditos de IA: cada consulta usa 1", "AI credits: each query uses 1")}
            >
              {wallet.aiCredits} {tL(lang, "créditos IA", "AI credits")}
            </div>

            <button
              onClick={syncWithHiveMind}
              disabled={loading}
              className={`px-4 py-1.5 rounded-full border text-[8px] font-black uppercase transition-all ${loading ? "border-emerald-500 text-emerald-500 animate-pulse" : "border-white/10 text-gray-500 hover:border-emerald-500 hover:text-white"}`}
            >
              {loading
                ? tL(lang, "[ SINCRONIZANDO ]", "[ SYNCHRONIZING ]")
                : tL(lang, "[ ESCANEAR_RED ]", "[ SCAN_NETWORK ]")}
            </button>
          </div>
        </div>

        {analysis ? (
          <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
            <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl shadow-inner">
              <p className="text-[7px] text-emerald-500 font-black uppercase mb-2 tracking-widest italic flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />{" "}
                {tL(lang, "RESPUESTA DEL NÚCLEO:", "CORE RESPONSE:")}
              </p>
              <p className="text-xs text-gray-300 font-mono leading-relaxed italic">
                {analysis}
              </p>
            </div>
          </div>
        ) : (
          <div className="py-10 text-center border border-dashed border-white/5 rounded-3xl opacity-30 group-hover:opacity-50 transition-opacity">
            <p className="text-[9px] font-black uppercase tracking-[0.4em] italic text-gray-400">
              {tL(lang, "Esperando escaneo de frecuencia...", "Awaiting frequency scan...")}
            </p>
          </div>
        )}
      </div>
      {/* 🟢 PEGAR AQUÍ, JUSTO ANTES DEL CIERRE FINAL */}
      <PaywallModal
        isOpen={isPaywallOpen}
        onClose={() => setIsPaywallOpen(false)}
        lang={lang}
      />
    </div>
  );
}
