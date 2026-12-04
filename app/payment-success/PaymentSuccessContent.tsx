"use client";
import { tL } from "@/lib/languages";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import { authJsonHeaders } from "@/lib/auth-fetch";
import { motion, AnimatePresence } from "framer-motion";
import PesosReturn from "./PesosReturn";

// --- 🔥 COMPONENTE GLITCH (ADN UMBRAL) ---
const GlitchText = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div className={`relative group ${className}`}>
    <span className="relative z-10">{children}</span>
    <span className="absolute top-0 left-0 -translate-x-[3px] text-[#ff0055] opacity-80 group-hover:animate-pulse z-0">
      {children}
    </span>
    <span className="absolute top-0 left-0 translate-x-[3px] text-[#00ffff] opacity-80 group-hover:animate-pulse z-0">
      {children}
    </span>
  </div>
);

export default function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const { lang } = useLang();
  const [isActivating, setIsActivating] = useState(true);

  const slug = searchParams.get("slug") || "RED_UMBRAL";
  const type = searchParams.get("type");
  const subscriptionId = searchParams.get("subscription_id");
  const isP2P = type === "P2P";
  const themeColor = isP2P ? "#39ff14" : "#9333ea"; // Verde P2P vs Azul Community

  // 🪙 Vuelve de pagar con cripto: se le pide al servidor que confirme ese cobro con Helio.
  const cryptoId = searchParams.get("crypto");
  useEffect(() => {
    if (!cryptoId || !/^[0-9a-f-]{36}$/i.test(cryptoId)) return;
    let tries = 0;
    const confirm = async () => {
      tries++;
      try {
        const res = await fetch("/api/crypto/status", { method: "POST", headers: await authJsonHeaders(), body: JSON.stringify({ id: cryptoId }) });
        const d = await res.json().catch(() => ({}));
        if (d?.status === "pending" && tries < 10) setTimeout(confirm, 5000);
      } catch {
        if (tries < 10) setTimeout(confirm, 5000);
      }
    };
    confirm();
  }, [cryptoId]);

  useEffect(() => {
    const activate = async () => {
      if (isP2P || !subscriptionId) {
        setTimeout(() => setIsActivating(false), 2000);
        return;
      }
      await supabase
        .from("purchases")
        .update({ status: "active" })
        .eq("subscription_id", subscriptionId);
      setIsActivating(false);
    };
    activate();
  }, [subscriptionId, isP2P]);

  // 🇨🇴 Vuelve de pagar en pesos con Wompi: se muestra cómo quedó ese pago (no el éxito genérico).
  const pesosId = searchParams.get("pesos");
  if (pesosId && /^[0-9a-f-]{36}$/i.test(pesosId)) {
    return <PesosReturn id={pesosId} txId={searchParams.get("id")} />;
  }
  if (isActivating) {
    return (
      <div className="min-h-screen bg-transparent flex flex-col items-center justify-center relative font-mono selection:bg-[#39ff14] selection:text-black">
        {/* --- 1. CAPA DE FONDO (Sin recortes) --- */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute inset-0 opacity-[0.05] text-[8px] text-blue-400 break-all leading-none">
            {Array(150).fill("01011001_BUNKER_SYSTEM_AUTH_").join(" ")}
          </div>
          {/* Rayos Verticales */}
          {Array(6)
            .fill(0)
            .map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: "-100%", opacity: 0 }}
                animate={{ y: "100%", opacity: [0, 0.2, 0] }}
                transition={{
                  repeat: Infinity,
                  duration: 2 + Math.random() * 2,
                  delay: i * 0.5,
                }}
                className="absolute w-[1px] h-40 bg-gradient-to-b from-transparent via-blue-500 to-transparent"
                style={{ left: `${15 + i * 15}%` }}
              />
            ))}
        </div>
        {/* --- 2. CONTENIDO CENTRAL (HEXÁGONO Y ACCESS) --- */}
        <div className="flex flex-col items-center justify-center z-10">
          {/* Spinner Hexagonal */}
          <div className="relative mb-20">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              className="w-40 h-40 border-2 border-transparent border-t-blue-500 rounded-full flex items-center justify-center"
            >
              <div className="absolute top-0 w-2 h-2 bg-blue-400 rounded-full shadow-[0_0_20px_#a855f7]" />
            </motion.div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-24 h-24 clip-path-hexagon flex items-center justify-center border-2 border-blue-500/50 bg-blue-500/10">
                <span className="text-4xl animate-pulse">
                  {isP2P ? "⚡" : "🛡️"}
                </span>
              </div>
            </div>
          </div>

          {/* Texto ACCESS - REPARADO (Letras pegadas y sólidas) */}
          <div className="text-center mt-8">
            <h2
              className="text-white font-[1000] tracking-tight uppercase text-4xl animate-pulse"
              style={{ textShadow: `0 0 25px ${themeColor}` }}
            >
              {tL(lang, "ACCESO", "ACCESS")}
            </h2>
            <div className="mt-4 text-[9px] text-blue-500/60 tracking-[0.5em] font-black uppercase">
              {tL(lang, "Sincronizando...", "Syncing...")}
            </div>
          </div>
        </div>{" "}
        {/* Este cierra el contenedor del hexágono + texto */}
        {/* --- 3. BARRA DE ESTADO (FUERA DE CUALQUIER RECORTE) --- */}
        {/* Usamos fixed para asegurar que ignore cualquier contenedor padre */}
        <div className="fixed bottom-12 left-0 right-0 z-50 flex justify-center px-4">
          <div className="flex items-center gap-6 text-[9px] text-white font-bold uppercase tracking-[0.3em] border border-blue-500/40 p-3 px-10 rounded-full bg-black shadow-[0_0_30px_rgba(0,0,0,1)]">
            <span className="text-blue-500/60">PROTOCOL_v2.5</span>
            <span className="text-gray-800">|</span>
            <span className="whitespace-nowrap">CALIBRATING_CORE</span>
            <span className="text-gray-800">|</span>
            <div className="flex items-center gap-3 whitespace-nowrap">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
              <span className="text-emerald-400">LATENCY: 14ms</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-transparent text-white font-sans selection:bg-blue-500/30 flex flex-col items-center justify-center p-6 overflow-hidden relative">
      {/* CAPA DE PULSO ATMOSFÉRICO (IGUAL A TU COMMUNITY PAGE) */}
      <div className="fixed inset-0 pointer-events-none z-0 bg-[radial-gradient(circle_at_center,rgba(168,85,247,0.05)_0%,transparent_70%)] animate-pulse" />

      {/* 🛡️ CONTENEDOR BRUTALISTA DE IMPACTO */}
      <motion.section
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 w-full max-w-2xl bg-[#080808] border-2 border-white/5 p-12 md:p-20 rounded-[50px] shadow-[0_0_100px_rgba(0,0,0,1)] text-center overflow-hidden"
      >
        {/* Rayo de fondo sutil */}
        <div className="absolute inset-0 opacity-[0.03] text-[8px] break-all pointer-events-none font-mono">
          {Array(100).fill("01011001BUNKER_ACCESS01011001_").join(" ")}
        </div>

        {/* ICONO DE NODO (HEXÁGONO ESTILO PERFIL) */}
        <motion.div
          initial={{ y: -20 }}
          animate={{ y: 0 }}
          className="w-32 h-32 mx-auto mb-12 flex items-center justify-center text-6xl bg-blue-900/20 border-2 border-blue-500/40 rounded-[35px] shadow-[0_0_50px_rgba(147,51,234,0.2)] transform rotate-3"
          style={{ borderColor: themeColor }}
        >
          {isP2P ? "⚡" : "🛡️"}
        </motion.div>

        <header className="mb-12">
          <h4 className="text-[10px] font-black uppercase tracking-[0.5em] text-blue-500 italic mb-4">
            {tL(lang, "Protocolo de Acceso Completado", "Access Protocol Completed")}
          </h4>
          <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-none mb-6">
            <GlitchText>
              {isP2P
                ? tL(lang, "CAPITAL SINCRONIZADO", "CAPITAL SYNCED")
                : tL(lang, "NODO ACTIVADO", "NODE ACTIVE")}
            </GlitchText>
          </h1>
        </header>

        {/* DESCRIPCIÓN CON BORDE LATERAL (TUS MÓDULOS) */}
        <div
          className="bg-black/40 border-l-4 p-8 text-left mb-12 rounded-r-3xl"
          style={{ borderColor: themeColor }}
        >
          <p className="text-[11px] font-black uppercase tracking-[0.2em] leading-relaxed text-gray-400">
            {isP2P
              ? tL(lang, ">> EL FLUJO DE ENERGÍA HA SIDO VALIDADO. TU TERMINAL DE ARBITRAJE REFLEJARÁ EL CAPITAL EN LOS PRÓXIMOS CICLOS DE RED.", ">> ENERGY FLOW VALIDATED. YOUR ARBITRAGE TERMINAL WILL REFLECT CAPITAL IN NEXT NETWORK CYCLES.")
              : lang === "es"
                ? `>> VÍNCULO EXITOSO CON LA FRECUENCIA "${slug}". TU IDENTIDAD AHORA POSEE AUTORIDAD TOTAL SOBRE ESTE NODO.`
                : `>> SUCCESSFUL LINK WITH FREQUENCY "${slug}". YOUR IDENTITY NOW HAS TOTAL AUTHORITY OVER THIS NODE.`}
          </p>
        </div>

        {/* BOTÓN (ESTILO TU BOTÓN DE '💎 GESTIONAR') */}
        <div className="flex flex-col gap-4">
          <Link
            href={isP2P ? "/market" : `/${slug}`}
            className="bg-white text-black py-6 rounded-[25px] font-black uppercase text-[12px] tracking-[0.3em] hover:bg-blue-600 hover:text-white transition-all transform hover:scale-105 active:scale-95 shadow-[0_20px_40px_rgba(0,0,0,0.4)]"
          >
            {isP2P
              ? tL(lang, "VOLVER AL MERCADO", "BACK TO MARKET")
              : tL(lang, "ENTRAR AL UMBRAL", "ENTER THRESHOLD")}
          </Link>
        </div>

        {/* FOOTER TÉCNICO (IDÉNTICO A TUS MODULOS) */}
        <div className="mt-16 pt-8 border-t border-white/5 flex justify-between items-center opacity-30">
          <span className="text-[8px] font-black uppercase tracking-widest text-blue-400">
            System_v2.0_Confirm
          </span>
          <div className="flex gap-1">
            {Array(5)
              .fill(0)
              .map((_, i) => (
                <div
                  key={i}
                  className="w-1 h-1 bg-blue-500 rounded-full animate-ping"
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
          </div>
        </div>
      </motion.section>

      {/* ETIQUETA DE SEGURIDAD EN ESQUINA */}
      <div className="absolute bottom-10 right-10 opacity-20 hidden md:block">
        <p className="text-[7px] font-black text-white uppercase tracking-[1em] vertical-text transform rotate-90">
          UMBRAL_SECURE_NODO
        </p>
      </div>
    </main>
  );
}
