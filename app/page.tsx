"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { useLang } from "@/context/LanguageContext"; // Corregí la ruta de importación si es necesario

export default function HomePage() {
  const { t } = useLang();
  const router = useRouter();

  // --- EL CEREBRO QUE ROMPE EL BUCLE ---
  useEffect(() => {
    // Escuchamos cambios en la autenticación
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Si el evento es un inicio de sesión exitoso (como al venir del Magic Link)
      if (session) {
        router.push("/explore");
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);
  // -------------------------------------

  return (
    <main className="relative min-h-screen bg-[#050505] text-white overflow-hidden">
      {/* 1. EL RESPLANDOR (Glow effect) */}
      <div className="absolute top-[-10%] left-1/2 -z-0 h-[500px] w-[600px] -translate-x-1/2 rounded-full bg-blue-600/20 blur-[120px] opacity-50" />

      {/* 2. CONTENIDO PRINCIPAL */}
      <section className="relative z-10 pt-32 px-6 flex flex-col items-center text-center">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-tight max-w-4xl">
          {t.heroTitle}
        </h1>

        <p className="mt-6 text-xl md:text-2xl text-gray-400 max-w-2xl">
          {t.heroSubtitle}
        </p>

        <div className="mt-10">
          <Link
            href="/explore"
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-full font-bold text-lg transition-all shadow-[0_0_20px_rgba(37,99,235,0.4)] inline-block"
          >
            {t.heroCTA}
          </Link>
        </div>
      </section>

      {/* 3. SECCIÓN DE INFORMACIÓN (Tarjetas) */}
      <section className="relative z-10 max-w-5xl mx-auto mt-32 grid md:grid-cols-2 gap-16 px-6 pb-20 items-start">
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

        {/* Tarjeta con efecto Glassmorphism */}
        <div className="bg-white/5 border border-white/10 p-10 rounded-3xl backdrop-blur-sm space-y-6">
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
