"use client";

import Link from "next/link";
import { useLang } from "./context/LanguageContext";

export default function HomePage() {
  const { t } = useLang();

  return (
    <main className="min-h-screen bg-[#050505] text-white px-6 py-20 flex flex-col items-center">
      <section className="max-w-4xl text-center space-y-8">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-tight">
          {t.heroTitle}
        </h1>

        <p className="text-xl md:text-2xl text-gray-400 max-w-2xl mx-auto">
          {t.heroSubtitle}
        </p>

        <div className="pt-4">
          <Link
            href="/explore"
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-full font-bold text-lg transition-all inline-block"
          >
            {t.heroCTA}
          </Link>
        </div>
      </section>

      {/* ================= INFO SECTION ================= */}
      <section className="max-w-5xl mt-32 grid md:grid-cols-2 gap-16 items-start">
        <div className="space-y-12">
          <div>
            <h3 className="text-2xl font-bold mb-2 text-blue-400">
              {t.realCommunitiesTitle}
            </h3>
            <p className="text-gray-300 leading-relaxed">
              {t.realCommunitiesDesc}
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-2 text-blue-400">
              {t.deepConversationsTitle}
            </h3>
            <p className="text-gray-300 leading-relaxed">
              {t.deepConversationsDesc}
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-2 text-blue-400">
              {t.intentionalAccessTitle}
            </h3>
            <p className="text-gray-300 leading-relaxed">
              {t.intentionalAccessDesc}
            </p>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-10 rounded-3xl space-y-6">
          <h2 className="text-3xl font-bold">{t.notSocialTitle}</h2>
          <p className="text-gray-400 leading-relaxed">{t.notSocialDesc}</p>

          <Link
            href="/explore"
            className="inline-block text-blue-400 font-bold hover:underline"
          >
            {t.explore} →
          </Link>
        </div>
      </section>
    </main>
  );
}
