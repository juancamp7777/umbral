"use client";
import Link from "next/link";
import ArbitrageTerminal from "../components/ArbitrageTerminal";
import { useAuth } from "../context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import { tL } from "@/lib/languages";
import { P2P_MARKET_ENABLED } from "@/lib/config";

export default function MarketPage() {
  const { user } = useAuth();
  const { lang } = useLang();

  if (!P2P_MARKET_ENABLED) {
    return (
      <main className="min-h-screen bg-transparent pt-32 p-6">
        <div className="mx-auto max-w-lg rounded-[32px] border border-white/10 bg-white/[0.02] p-10 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-2xl">⚡</div>
          <h1 className="text-2xl font-black italic tracking-tight text-white">
            {tL(lang, "Mercado de energía en pausa", "Energy market paused")}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-gray-400">
            {tL(
              lang,
              "Lo estamos rehaciendo para que cada compra entregue la energía al instante y con garantía. Mientras tanto, la energía se gana participando en tus comunidades.",
              "We're rebuilding it so every purchase delivers energy instantly and safely. Meanwhile, you earn energy by taking part in your communities.",
            )}
          </p>
          <Link href="/explore" className="mt-8 inline-block rounded-2xl bg-white px-6 py-3 text-sm font-bold text-black transition hover:bg-blue-600 hover:text-white">
            {tL(lang, "Explorar comunidades", "Explore communities")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-transparent pt-32 p-6">
      <div className="max-w-7xl mx-auto">
        <ArbitrageTerminal user={user} lang={lang} />
      </div>
    </main>
  );
}
