"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";
import { faqSections } from "@/lib/faq";

/**
 * ❓ Preguntas frecuentes (/faq): todas las respuestas a la vista, agrupadas por tema, con un
 * índice para saltar a cada grupo. El texto sale de lib/faq.ts, lo mismo que leen los
 * buscadores y las IA (datos estructurados y /llms-full.txt).
 */
export default function FaqContent() {
  const { lang } = useLang();
  const sections = faqSections(lang);
  const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";

  return (
    <main className="relative min-h-screen bg-transparent px-5 pb-24 pt-32 text-white">
      <div className="mx-auto max-w-3xl">
        <Link
          href="/pricing"
          className={`inline-flex items-center gap-2 rounded-lg text-sm text-gray-400 transition hover:text-white ${focusRing}`}
        >
          <ArrowLeft size={16} aria-hidden />
          {tL(lang, "Precios", "Pricing")}
        </Link>

        <h1 className="mt-8 text-4xl font-black italic tracking-tight md:text-5xl">
          {tL(lang, "Preguntas frecuentes", "Frequently asked questions")}
        </h1>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-gray-300">
          {tL(
            lang,
            "Lo que más nos preguntan sobre Umbral: cuánto cuesta, cómo cobras, qué trae y quién está detrás.",
            "What people ask us most about Umbral: what it costs, how you get paid, what it includes and who is behind it.",
          )}
        </p>

        <nav aria-label={tL(lang, "Temas", "Topics")} className="mt-8 flex flex-wrap gap-2">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={`rounded-full border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:border-white/30 hover:text-white ${focusRing}`}
            >
              {s.title}
            </a>
          ))}
        </nav>

        {sections.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-t`} className="mt-14 scroll-mt-32">
            <h2 id={`${s.id}-t`} className="text-sm font-semibold text-blue-300">
              {s.title}
            </h2>
            <div className="mt-4 space-y-4">
              {s.items.map((item) => (
                <article key={item.id} id={item.id} className="scroll-mt-32 rounded-3xl border border-white/5 bg-white/[0.02] p-6 md:p-7">
                  <h3 className="text-lg font-semibold leading-snug text-white">{item.q}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-gray-300">{item.a}</p>
                </article>
              ))}
            </div>
          </section>
        ))}

        <section className="mt-16 flex flex-col gap-3 rounded-[28px] border border-white/10 bg-white/[0.02] p-7 sm:flex-row sm:items-center sm:justify-between md:p-8">
          <p className="text-[15px] leading-relaxed text-gray-300">
            {tL(lang, "¿Te quedó una duda? Escríbenos y te respondemos.", "Still have a question? Write to us and we'll answer.")}
          </p>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/support"
              className={`rounded-2xl border border-white/15 px-5 py-3 text-center text-sm font-bold text-white transition hover:border-white/30 hover:bg-white/5 ${focusRing}`}
            >
              {tL(lang, "Escribir a soporte", "Contact support")}
            </Link>
            <Link
              href="/creator/new-community"
              className={`rounded-2xl bg-blue-600 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-blue-500 ${focusRing}`}
            >
              {tL(lang, "Crear mi comunidad", "Create my community")}
            </Link>
          </div>
        </section>

        <footer className="mt-16 text-center text-xs text-gray-600">
          {tL(lang, "Operado por Nexus Flow · Fundador: Juan Sebastián Campos Malaver", "Operated by Nexus Flow · Founder: Juan Sebastián Campos Malaver")}
        </footer>
      </div>
    </main>
  );
}
