"use client";
import ArbitrageTerminal from "../components/ArbitrageTerminal";
import { useAuth } from "../context/AuthContext"; // Asumo que usas tu contexto de Auth
import { useLang } from "@/context/LanguageContext"; // Tu contexto de lenguaje

export default function MarketPage() {
  const { user } = useAuth();
  const { lang } = useLang();

  return (
    <main className="min-h-screen bg-transparent pt-32 p-6">
      <div className="max-w-7xl mx-auto">
        {/* 🚀 INYECCIÓN DE LA TERMINAL BLINDADA */}
        <ArbitrageTerminal user={user} lang={lang} />
      </div>
    </main>
  );
}
