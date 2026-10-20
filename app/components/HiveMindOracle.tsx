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
    if (!posts?.length && !userHistory?.length) {
      setAnalysis(tL(lang, "Todavía no hay publicaciones para analizar. Publica algo primero.", "There are no posts to analyze yet. Post something first."));
      return;
    }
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
          prompt: `Publicaciones recientes de la comunidad: ${contextText || "(todavía no hay)"}.
Mi energía: ${userSignature.energy}. Lo último que hice: ${userSignature.recentActions}`,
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
        tL(lang, "No se pudo conectar. Inténtalo de nuevo.", "Couldn't connect. Try again."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="md:col-span-2 rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600/15 text-2xl">🧠</div>
          <div>
            <h3 className="font-display text-xl font-bold text-white">{tL(lang, "Asistente IA", "AI assistant")}</h3>
            <p className="mt-1 text-sm text-gray-400">
              {tL(lang, "Resume de qué se habla en la comunidad y te sugiere qué hacer hoy.", "Sums up what the community is talking about and suggests what to do today.")}
            </p>
          </div>
        </div>
        <span
          className="rounded-full bg-white/5 px-3 py-1 text-[12px] tabular-nums text-gray-300"
          title={tL(lang, "Créditos de IA: cada consulta usa 1", "AI credits: each query uses 1")}
        >
          {wallet.aiCredits} {tL(lang, "créditos IA", "AI credits")}
        </span>
      </div>

      {analysis ? (
        <div className="mt-5 rounded-2xl border border-blue-500/20 bg-blue-600/[0.05] p-5">
          <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-gray-200">{analysis}</p>
        </div>
      ) : null}

      <button
        onClick={syncWithHiveMind}
        disabled={loading}
        className="mt-5 w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60"
      >
        {loading
          ? tL(lang, "Analizando…", "Analyzing…")
          : analysis
            ? tL(lang, "Analizar de nuevo · 1 crédito IA", "Analyze again · 1 AI credit")
            : tL(lang, "Analizar la comunidad · 1 crédito IA", "Analyze the community · 1 AI credit")}
      </button>
      {/* 🟢 PEGAR AQUÍ, JUSTO ANTES DEL CIERRE FINAL */}
      <PaywallModal
        isOpen={isPaywallOpen}
        onClose={() => setIsPaywallOpen(false)}
        lang={lang}
      />
    </div>
  );
}
