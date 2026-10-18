"use client";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";
import { Percent, Gift, TrendingUp } from "lucide-react";

export default function BenefitsPage() {
  const { lang } = useLang();
  const es = lang === "es";

  const tiers = [
    { rate: "5%", when: tL(lang, "Por defecto", "Default") },
    { rate: "4%", when: tL(lang, "Tras generar ~$2.000 en ventas", "After ~$2,000 in sales") },
    { rate: "3%", when: tL(lang, "Tras generar ~$10.000 en ventas", "After ~$10,000 in sales") },
  ];

  return (
    <main className="min-h-screen bg-transparent text-white p-8 md:p-20 relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/10 blur-[120px]" />

      <header className="mb-16 border-l-4 border-emerald-500 pl-8">
        <h1 className="text-5xl md:text-6xl font-[1000] uppercase italic tracking-tighter">
          {tL(lang, "Recompensas de Creador", "Creator Rewards")}
        </h1>
        <p className="text-emerald-500/60 text-[10px] font-black uppercase tracking-[0.4em] mt-4">
          {tL(lang, "Entre más vendes, más ganas — y nunca pierdes", "The more you sell, the more you earn — and you never lose")}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl">
        {/* COMISIÓN POR VOLUMEN */}
        <div className="bg-gradient-to-br from-[#0a0a0a] to-[#0f1a15] border border-emerald-500/20 p-10 rounded-[40px] shadow-2xl">
          <div className="w-12 h-12 bg-emerald-500/15 rounded-2xl flex items-center justify-center mb-6 text-emerald-400">
            <Percent size={22} />
          </div>
          <h3 className="text-2xl font-black uppercase italic mb-3">
            {tL(lang, "Comisión por volumen", "Volume-based fee")}
          </h3>
          <p className="text-gray-400 text-sm leading-relaxed mb-8">
            {es
              ? "Mientras más ventas reales generas, menor es tu comisión. Baja sola, automáticamente — sin trámites."
              : "The more real sales you generate, the lower your fee. It drops automatically — no paperwork."}
          </p>
          <div className="space-y-3">
            {tiers.map((t, i) => (
              <div key={i} className="flex items-center justify-between bg-black/40 border border-white/5 rounded-2xl px-5 py-3">
                <span className="text-2xl font-[1000] italic text-emerald-400">{t.rate}</span>
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 text-right">{t.when}</span>
              </div>
            ))}
          </div>
          <p className="mt-5 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-emerald-500/70">
            <TrendingUp size={13} /> {tL(lang, "Siempre ganas más en total", "You always earn more overall")}
          </p>
        </div>

        {/* REGALO DE BIENVENIDA */}
        <div className="bg-gradient-to-br from-[#0a0a0a] to-[#1a0f1a] border border-blue-500/20 p-10 rounded-[40px] shadow-2xl">
          <div className="w-12 h-12 bg-blue-500/15 rounded-2xl flex items-center justify-center mb-6 text-blue-400">
            <Gift size={22} />
          </div>
          <h3 className="text-2xl font-black uppercase italic mb-3">
            {tL(lang, "Regalo de bienvenida", "Welcome gift")}
          </h3>
          <p className="text-gray-400 text-sm leading-relaxed mb-8">
            {es
              ? "En tu PRIMERA venta real te regalamos energía para el Oráculo IA — para que pruebes las herramientas premium sin pagar."
              : "On your FIRST real sale we gift you AI Oracle energy — so you can try the premium tools for free."}
          </p>
          <div className="bg-black/40 border border-blue-500/20 rounded-2xl px-6 py-5 flex items-baseline gap-3">
            <span className="text-4xl font-[1000] italic text-blue-400">+50</span>
            <span className="text-[11px] font-black uppercase tracking-widest text-gray-400">{tL(lang, "créditos de energía IA", "AI energy credits")}</span>
          </div>
          <p className="mt-5 text-[10px] font-black uppercase tracking-widest text-gray-600">
            {tL(lang, "Se acredita solo cuando haces tu primera venta.", "Credited automatically on your first sale.")}
          </p>
        </div>
      </div>

      <footer className="mt-16 max-w-2xl">
        <p className="text-[9px] font-mono text-gray-600 uppercase tracking-widest leading-loose">
          {es
            ? "Todas las recompensas están atadas a ventas reales. No dependen de miembros gratis — la plataforma gana contigo, nunca a tu costa."
            : "All rewards are tied to real sales. They don't depend on free members — the platform wins with you, never at your expense."}
        </p>
      </footer>
    </main>
  );
}
