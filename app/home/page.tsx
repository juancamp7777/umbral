"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { translations } from "../lib/languages"; // Conexión al diccionario
import EvolucionNodo from "../components/EvolucionNodo";
export default function HomePage() {
  const router = useRouter();
  const [lang, setLang] = useState<"es" | "en">("es");
  const t = translations[lang];
  // Dentro de app/home/page.tsx
  useEffect(() => {
    // 🛡️ PROTOCOLO DE RE-ILUMINACIÓN TÁCTICA
    // Asegura que el búnker sea visible tras el salto de la terminal
    document.body.style.opacity = "1";
    document.body.style.filter = "none";

    // Opcional: Asegurar que el fondo negro se mantenga firme
    document.body.style.backgroundColor = "#050505";
  }, []);
  useEffect(() => {
    // Sincronizar idioma con el Header
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);

    const checkUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
    };
    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event: string, session: any) => {
      // 👈 Tipado inyectado
      if (event === "SIGNED_IN" && session) {
        router.push("/explore");
      }
    });
    return () => subscription.unsubscribe();
  }, [router]);

  return (
    <main className="relative min-h-screen bg-transparent text-white overflow-hidden font-sans">
      {/* --- EFECTOS VISUALES DE ALTA GAMA --- */}
      <div className="absolute top-[-20%] left-1/2 -z-0 h-[800px] w-[800px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[150px] animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] -z-0 h-[400px] w-[400px] rounded-full bg-indigo-600/5 blur-[120px]" />
      {/* --- HERO SECTION --- */}
      <section className="relative z-10 pt-48 px-6 flex flex-col items-center text-center">
        <div className="mb-6 px-4 py-1 border border-blue-500/20 rounded-full bg-blue-500/5">
          <span className="text-[10px] font-black uppercase tracking-[0.5em] text-blue-400">
            System Status: Online
          </span>
        </div>

        <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-[0.9] max-w-5xl italic uppercase mb-8">
          {t.heroTitle}
        </h1>

        <p className="text-gray-500 text-lg md:text-xl max-w-2xl font-bold uppercase tracking-wide opacity-80">
          {t.heroSubtitle}
        </p>

        <div className="mt-12 flex flex-col md:flex-row gap-6">
          <Link
            href="/explore"
            className="bg-emerald-500 hover:bg-emerald-400 text-black px-12 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.3em] transition-all shadow-[0_0_40px_rgba(16,185,129,0.35)] active:scale-95"
          >
            {t.heroCTA}
          </Link>
          <Link
            href="/register"
            className="bg-white/5 border border-white/10 text-white px-12 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.3em] hover:bg-white/10 transition-all active:scale-95"
          >
            {t.navRegister}
          </Link>
        </div>
      </section>
      <EvolucionNodo />
      {/* --- FEATURE GRID --- */}
      <section className="relative z-10 max-w-6xl mx-auto mt-48 grid md:grid-cols-2 gap-20 px-6 pb-32">
        <div className="space-y-16">
          <div className="group">
            <h3 className="text-xs font-black mb-4 text-blue-500 uppercase tracking-[0.5em] italic flex items-center gap-3">
              <span className="w-8 h-px bg-blue-500/30"></span>{" "}
              {t.realCommunitiesTitle}
            </h3>
            <p className="text-xl text-gray-400 font-bold uppercase tracking-tight leading-snug group-hover:text-white transition-colors">
              {t.realCommunitiesDesc}
            </p>
          </div>

          <div className="group">
            <h3 className="text-xs font-black mb-4 text-blue-500 uppercase tracking-[0.5em] italic flex items-center gap-3">
              <span className="w-8 h-px bg-blue-500/30"></span>{" "}
              {t.deepConversationsTitle}
            </h3>
            <p className="text-xl text-gray-400 font-bold uppercase tracking-tight leading-snug group-hover:text-white transition-colors">
              {t.deepConversationsDesc}
            </p>
          </div>

          <div className="group">
            <h3 className="text-xs font-black mb-4 text-blue-500 uppercase tracking-[0.5em] italic flex items-center gap-3">
              <span className="w-8 h-px bg-blue-500/30"></span>{" "}
              {t.intentionalAccessTitle}
            </h3>
            <p className="text-xl text-gray-400 font-bold uppercase tracking-tight leading-snug group-hover:text-white transition-colors">
              {t.intentionalAccessDesc}
            </p>
          </div>
        </div>

        {/* ... (Todo tu código anterior de Feature Grid) */}

        {/* --- BOX DESTACADO --- */}
        <div className="relative p-1 bg-gradient-to-br from-blue-500/20 to-transparent rounded-[48px]">
          <div className="bg-[#0a0a0a] p-12 md:p-16 rounded-[44px] space-y-8 h-full flex flex-col justify-center">
            <div className="text-4xl">🛡️</div>
            <h2 className="text-4xl font-black italic uppercase tracking-tighter leading-none text-white">
              {t.notSocialTitle}
            </h2>
            <p className="text-gray-500 font-bold uppercase tracking-widest leading-relaxed text-sm">
              {t.notSocialDesc}
            </p>

            <Link
              href="/explore"
              className="inline-flex items-center gap-4 text-blue-400 font-black uppercase text-[10px] tracking-[0.4em] hover:text-white transition-all group"
            >
              {t.explore}{" "}
              <span className="group-hover:translate-x-2 transition-transform">
                →
              </span>
            </Link>
          </div>
        </div>
      </section>{" "}
      {/* Aquí termina la Grid */}
      {/* EL FOOTER VA AQUÍ, AFUERA DE TODO, ANTES DE CERRAR EL MAIN */}
      {/* --- FOOTER ACTUALIZADO PARA APROBACIÓN DE PADDLE --- */}
      <footer className="relative z-10 w-full py-16 px-6 border-t border-white/5 bg-[#050505]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-12 text-center md:text-left">
          <div className="space-y-4">
            <div className="flex items-center gap-3 opacity-60 hover:opacity-100 transition-opacity justify-center md:justify-start">
              <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-emerald-500 rounded flex items-center justify-center font-black text-white text-xs shadow-[0_0_15px_rgba(147,51,234,0.4)]">
                U
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white">
                  Umbral
                </p>
                <p className="text-[8px] text-gray-500 uppercase tracking-widest">
                  {t.footerInfrastructure}
                </p>
              </div>
            </div>
            {/* 1. INYECCIÓN DE NOMBRE LEGAL (REQUISITO PADDLE) */}
            <p className="text-[9px] text-gray-600 font-black uppercase tracking-[0.3em] italic">
              Operado por NEXUS FLOW · Fundador: Juan Sebastián Campos Malaver
            </p>
          </div>

          <nav className="flex flex-wrap justify-center gap-6 md:gap-10">
            {/* ENLACE DE PRECIOS */}
            <Link
              href="/pricing"
              className="text-[10px] text-blue-500 hover:text-white uppercase font-black tracking-widest transition-colors underline decoration-blue-500/30 underline-offset-8 italic"
            >
              {lang === "es" ? "PRECIOS" : "PRICING"}
            </Link>

            {/* ESTA ES LA LÍNEA QUE ARREGLA TODO: Navega internamente a /support */}
            <Link
              href="/support"
              className="text-[10px] text-gray-500 hover:text-blue-400 uppercase font-black tracking-widest transition-colors italic"
            >
              {lang === "es" ? "SOPORTE TÉCNICO" : "TECHNICAL SUPPORT"}
            </Link>

            {/* TÉRMINOS Y CONDICIONES */}
            <Link
              href="/terms"
              className="text-[10px] text-gray-500 hover:text-blue-400 uppercase font-black tracking-widest transition-colors italic"
            >
              {t.footerTerms}
            </Link>

            {/* POLÍTICA DE PRIVACIDAD */}
            <Link
              href="/privacy"
              className="text-[10px] text-gray-500 hover:text-blue-400 uppercase font-black tracking-widest transition-colors italic"
            >
              {t.footerPrivacy}
            </Link>
          </nav>
          <p className="text-[9px] text-gray-800 uppercase tracking-widest font-medium">
            © 2026 Umbral Global.
          </p>
        </div>
      </footer>
    </main>
  );
}
