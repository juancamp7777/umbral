"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { useLang } from "@/context/LanguageContext";

export default function HomePage() {
  const { t } = useLang();
  const router = useRouter();

  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      // Solo redirigir automáticamente si el usuario acaba de hacer login
      // o si entra a la landing y no queremos que la vea si ya está logueado.
      // Si quieres poder "volver" a la landing, comenta la línea de abajo temporalmente.
      /* if (session) {
      router.push("/explore");
    } */
    };
    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Redirigir SOLO cuando el evento sea estrictamente un inicio de sesión exitoso
      if (event === "SIGNED_IN" && session) {
        router.push("/explore");
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

  return (
    <main className="relative min-h-screen bg-[#050505] text-white overflow-hidden">
      <div className="absolute top-[-10%] left-1/2 -z-0 h-[500px] w-[600px] -translate-x-1/2 rounded-full bg-blue-600/20 blur-[120px] opacity-50" />

      <section className="relative z-10 pt-32 px-6 flex flex-col items-center text-center">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-tight max-w-4xl italic uppercase">
          {t.heroTitle}
        </h1>

        <p className="mt-6 text-xl md:text-2xl text-gray-400 max-w-2xl font-light">
          {t.heroSubtitle}
        </p>

        <div className="mt-10 flex gap-4">
          <Link
            href="/explore"
            className="bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-full font-black text-lg transition-all shadow-xl shadow-blue-600/20 inline-block"
          >
            {t.heroCTA}
          </Link>
          <Link
            href="/register"
            className="bg-white/5 border border-white/10 text-white px-10 py-4 rounded-full font-black text-lg hover:bg-white/10 transition-all inline-block"
          >
            {t.register}
          </Link>
        </div>
      </section>

      <section className="relative z-10 max-w-5xl mx-auto mt-32 grid md:grid-cols-2 gap-16 px-6 pb-20 items-start">
        <div className="space-y-12 text-left">
          <div>
            <h3 className="text-2xl font-black mb-2 text-blue-400 uppercase tracking-tighter italic">
              {t.realCommunitiesTitle}
            </h3>
            <p className="text-gray-400 leading-relaxed font-medium">
              {t.realCommunitiesDesc}
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-black mb-2 text-blue-400 uppercase tracking-tighter italic">
              {t.deepConversationsTitle}
            </h3>
            <p className="text-gray-400 leading-relaxed font-medium">
              {t.deepConversationsDesc}
            </p>
          </div>

          <div>
            <h3 className="text-2xl font-black mb-2 text-blue-400 uppercase tracking-tighter italic">
              {t.intentionalAccessTitle}
            </h3>
            <p className="text-gray-400 leading-relaxed font-medium">
              {t.intentionalAccessDesc}
            </p>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 p-10 rounded-[40px] backdrop-blur-sm space-y-6 text-left">
          <h2 className="text-3xl font-black italic uppercase tracking-tighter">
            {t.notSocialTitle}
          </h2>
          <p className="text-gray-400 leading-relaxed font-medium">
            {t.notSocialDesc}
          </p>

          <Link
            href="/explore"
            className="inline-block text-blue-400 font-black uppercase text-sm tracking-widest hover:underline"
          >
            {t.explore} →
          </Link>
        </div>
      </section>
    </main>
  );
}
