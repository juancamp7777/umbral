"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import GlobalTelemetryMap from "../components/GlobalTelemetryMap";
import MarketPredator from "../components/MarketPredator";
import RadarConfigPanel from "../components/RadarConfigPanel";
import { Search, Zap, Globe, Sliders, Target, Lock } from "lucide-react";

export default function PredatorPage() {
  const { isLoading, isAuthenticated, hasPredator } = useAuth();
  const router = useRouter();

  const goUnlock = () =>
    router.push(isAuthenticated ? "/membership?type=predator&price=29" : "/register?redirect=/predator");

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // 🔓 HERRAMIENTA COMPLETA (premium)
  if (isAuthenticated && hasPredator) {
    return (
      <main className="min-h-screen max-w-6xl mx-auto px-6 py-16 space-y-10">
        <header className="space-y-2">
          <h1 className="text-5xl md:text-7xl font-[1000] italic uppercase tracking-tighter text-white flex items-center gap-4">
            <Search className="w-10 h-10 text-blue-500" /> MarketPredator
          </h1>
          <p className="text-[11px] font-black uppercase tracking-[0.4em] text-blue-400">
            Radar de prospección · Matriz Multi-Vector
          </p>
        </header>
        <RadarConfigPanel />
        <MarketPredator />
      </main>
    );
  }

  // 💎 PRE-LANDING (venta del valor)
  return (
    <main className="min-h-screen">
      {/* HERO */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-10 text-center">
        <p className="text-[11px] font-black uppercase tracking-[0.5em] text-blue-400 mb-5">
          Herramienta de lujo
        </p>
        <h1 className="text-5xl md:text-7xl font-[1000] italic uppercase tracking-tighter text-white leading-[0.95]">
          Encuentra clientes que{" "}
          <span className="text-[#a855f7]">ya están pidiendo</span> lo que vendes.
        </h1>
        <p className="mt-6 text-gray-400 text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
          MarketPredator rastrea YouTube, LinkedIn, Reddit, X y más en busca de gente
          expresando justo el dolor que tú resuelves — y te redacta el primer mensaje,
          listo para enviar.
        </p>
        <div className="mt-8 flex justify-center">
          <button
            onClick={goUnlock}
            className="bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs px-10 py-5 rounded-2xl transition-all active:scale-95 shadow-[0_0_40px_rgba(16,185,129,0.35)]"
          >
            Desbloquear MarketPredator →
          </button>
        </div>
      </section>

      {/* MAPA EN VIVO (gancho público, anonimizado) */}
      <section className="max-w-6xl mx-auto px-6 py-10">
        <p className="text-center text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 mb-4">
          Inteligencia capturada en tiempo real
        </p>
        <GlobalTelemetryMap lang="es" />
      </section>

      {/* VALOR */}
      <section className="max-w-5xl mx-auto px-6 py-12 grid md:grid-cols-2 gap-6">
        {[
          { icon: <Globe size={22} />, t: "Escaneo multi-vector", d: "Barre YouTube, LinkedIn, Reddit, X, TikTok, Facebook y Quora buscando señales de compra reales." },
          { icon: <Zap size={22} />, t: "IA que redacta por ti", d: "Gemini analiza cada prospecto y escribe el primer mensaje perfecto, en su idioma, sin sonar a vendedor." },
          { icon: <Sliders size={22} />, t: "Configurable a tu nicho", d: "Tú defines las palabras clave, las plataformas y el tono. El radar trabaja para TU negocio." },
          { icon: <Target size={22} />, t: "Mapa global de objetivos", d: "Mira en un mapa dónde están tus próximos clientes y prioriza los de mayor autoridad." },
        ].map((f, i) => (
          <div
            key={i}
            className="bg-[#0a0a0a] border border-white/5 rounded-[32px] p-8 hover:border-blue-500/30 transition-all"
          >
            <div className="text-blue-500 mb-4">{f.icon}</div>
            <h3 className="text-xl font-black uppercase italic tracking-tight text-white mb-2">
              {f.t}
            </h3>
            <p className="text-sm text-gray-400 leading-relaxed">{f.d}</p>
          </div>
        ))}
      </section>

      {/* CÓMO FUNCIONA */}
      <section className="max-w-4xl mx-auto px-6 py-12">
        <h2 className="text-3xl font-black uppercase italic tracking-tighter text-white text-center mb-10">
          De cero a clientes en 3 pasos
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            ["01", "Configura", "Pon tus palabras clave, plataformas y tono."],
            ["02", "Ejecuta", "El radar barre la web y captura prospectos con IA."],
            ["03", "Contacta", "Copia el mensaje listo y abre el perfil. Tú envías."],
          ].map(([n, t, d]) => (
            <div key={n}>
              <div className="text-5xl font-[1000] text-white/10 italic">{n}</div>
              <h4 className="text-lg font-black uppercase italic text-white mt-2">{t}</h4>
              <p className="text-sm text-gray-400 mt-1">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="max-w-3xl mx-auto px-6 py-16 text-center">
        <Lock className="w-8 h-8 text-blue-500 mx-auto mb-5" />
        <h2 className="text-4xl font-black uppercase italic tracking-tighter text-white">
          Desbloquea tu radar
        </h2>
        <p className="text-gray-400 mt-3 mb-8">
          Mientras otros adivinan a quién venderle, tú ya tienes la lista — con el mensaje escrito.
        </p>
        <button
          onClick={goUnlock}
          className="bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest text-xs px-12 py-5 rounded-2xl transition-all active:scale-95 shadow-[0_0_40px_rgba(16,185,129,0.35)]"
        >
          Desbloquear MarketPredator →
        </button>
      </section>
    </main>
  );
}
