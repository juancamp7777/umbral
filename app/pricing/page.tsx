"use client";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";

/**
 * 💲 Precios.
 * Fundar una comunidad es gratis. Umbral gana una comisión solo cuando el creador vende,
 * y esa comisión baja sola con el volumen (ver get_creator_rate en la base de datos).
 */
export default function PricingPage() {
  const { lang } = useLang();

  const perks = [
    tL(lang, "Tu comunidad con página propia", "Your community with its own page"),
    tL(lang, "Sala en vivo con subtítulos y voz traducidos a 13 idiomas", "Live room with translated captions and voice in 13 languages"),
    tL(lang, "Clases grabadas con subtítulos y chat", "Recorded classes with captions and chat"),
    tL(lang, "Eventos y clases programadas con enlace para invitar", "Events and scheduled classes with an invite link"),
    tL(lang, "Vende productos, recursos y clases: lo que pagan por PayPal te llega directo", "Sell products, resources and classes: PayPal payments go straight to you"),
  ];

  const tiers = [
    { rate: "5%", when: tL(lang, "Al empezar", "When you start") },
    { rate: "4%", when: tL(lang, "Después de ~$2.000 en ventas", "After ~$2,000 in sales") },
    { rate: "3%", when: tL(lang, "Después de ~$10.000 en ventas", "After ~$10,000 in sales") },
  ];

  const faq = [
    {
      q: tL(lang, "¿Cómo pago la comisión?", "How do I pay the commission?"),
      a: tL(
        lang,
        "El dinero de cada venta por PayPal te llega directo. La comisión se va sumando en tu panel de creador y la pagas desde ahí.",
        "The money from each PayPal sale goes straight to you. The commission adds up in your creator dashboard and you pay it from there.",
      ),
    },
    {
      q: tL(lang, "¿Qué pasa si no la pago?", "What if I don't pay it?"),
      a: tL(
        lang,
        "Si pasa de $50 o lleva más de 15 días sin pagar, tus cobros por PayPal se pausan. Se reactivan apenas la pagas.",
        "If it goes over $50 or stays unpaid for more than 15 days, your PayPal payments pause. They come back as soon as you pay.",
      ),
    },
    {
      q: tL(lang, "¿La sala en vivo tiene costo?", "Does the live room cost anything?"),
      a: tL(
        lang,
        "No. Crear salas y entrar a ellas es gratis, con la traducción incluida.",
        "No. Creating rooms and joining them is free, translation included.",
      ),
    },
  ];

  const focusRing = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <main className="relative min-h-screen overflow-hidden bg-transparent px-5 pb-24 pt-32 text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-40 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[140px]"
      />

      <div className="relative z-10 mx-auto max-w-5xl">
        <Link
          href="/"
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-gray-400 transition hover:text-white ${focusRing} focus-visible:outline-blue-400`}
        >
          <ArrowLeft size={16} aria-hidden /> {tL(lang, "Volver", "Back")}
        </Link>

        <header className="mx-auto mt-8 max-w-3xl text-center">
          <h1 className="text-5xl font-black uppercase italic leading-[0.95] tracking-tighter md:text-7xl">
            {tL(lang, "Crear es gratis", "Creating is free")}
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-gray-400">
            {tL(
              lang,
              "Fundar tu comunidad no cuesta nada. Umbral solo gana una comisión cuando tú vendes.",
              "Founding your community costs nothing. Umbral only earns a commission when you sell.",
            )}
          </p>
        </header>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {/* Creadores */}
          <section
            aria-labelledby="plan-creadores"
            className="rounded-[32px] bg-gradient-to-b from-blue-500/40 via-blue-500/10 to-white/5 p-px"
          >
            <div className="flex h-full flex-col rounded-[31px] bg-[#0a0a0c] p-8 md:p-10">
              <h2 id="plan-creadores" className="text-sm font-semibold text-blue-300">
                {tL(lang, "Para creadores", "For creators")}
              </h2>
              <p className="mt-3 flex items-baseline gap-3">
                <span className="text-6xl font-black italic tracking-tighter">$0</span>
                <span className="text-base text-gray-400">{tL(lang, "para siempre", "forever")}</span>
              </p>
              <ul className="mt-8 space-y-3.5">
                {perks.map((p) => (
                  <li key={p} className="flex gap-3 text-[15px] leading-snug text-gray-300">
                    <Check size={18} className="mt-0.5 shrink-0 text-emerald-400" aria-hidden />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/creator/new-community"
                className={`mt-10 block rounded-2xl bg-emerald-500 py-4 text-center text-sm font-black uppercase tracking-[0.2em] text-black shadow-[0_0_40px_rgba(16,185,129,0.25)] transition hover:bg-emerald-400 active:scale-[0.98] ${focusRing} focus-visible:outline-emerald-300`}
              >
                {tL(lang, "Crear mi comunidad", "Create my community")}
              </Link>
            </div>
          </section>

          {/* Comisión */}
          <section
            aria-labelledby="plan-comision"
            className="flex flex-col rounded-[32px] border border-white/10 bg-white/[0.02] p-8 md:p-10"
          >
            <h2 id="plan-comision" className="text-sm font-semibold text-emerald-300">
              {tL(lang, "Comisión por venta", "Fee per sale")}
            </h2>
            <p className="mt-3 flex items-baseline gap-3">
              <span className="text-6xl font-black italic tracking-tighter">5%</span>
              <span className="text-base text-gray-400">{tL(lang, "solo cuando vendes", "only when you sell")}</span>
            </p>
            <p className="mt-6 text-[15px] leading-relaxed text-gray-400">
              {tL(
                lang,
                "Mientras más vendes, menos pagas. Baja sola, sin trámites:",
                "The more you sell, the less you pay. It drops on its own, no paperwork:",
              )}
            </p>
            <ol className="mt-5 space-y-2.5">
              {tiers.map((t) => (
                <li
                  key={t.rate}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-white/5 bg-black/40 px-5 py-3.5"
                >
                  <span className="text-2xl font-black italic text-emerald-400">{t.rate}</span>
                  <span className="text-right text-sm text-gray-400">{t.when}</span>
                </li>
              ))}
            </ol>
            <p className="mt-auto pt-8 text-sm text-gray-500">
              {tL(lang, "Sin mensualidad ni costo por miembro.", "No monthly fee and no cost per member.")}
            </p>
          </section>
        </div>

        {/* Miembros */}
        <section
          aria-labelledby="plan-miembros"
          className="mt-6 flex flex-col gap-5 rounded-[28px] border border-white/10 bg-white/[0.02] p-7 md:flex-row md:items-center md:justify-between md:p-8"
        >
          <div>
            <h2 id="plan-miembros" className="text-sm font-semibold text-blue-300">
              {tL(lang, "Para miembros", "For members")}
            </h2>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-gray-300">
              {tL(
                lang,
                "Entrar a las comunidades es gratis. Solo pagas lo que cada creador venda: productos, recursos o clases.",
                "Joining communities is free. You only pay for what each creator sells: products, resources or classes.",
              )}
            </p>
          </div>
          <Link
            href="/explore"
            className={`shrink-0 rounded-2xl border border-white/15 px-6 py-3.5 text-center text-sm font-bold text-white transition hover:border-white/30 hover:bg-white/5 ${focusRing} focus-visible:outline-blue-400`}
          >
            {tL(lang, "Explorar comunidades", "Explore communities")}
          </Link>
        </section>

        {/* Preguntas */}
        <section aria-labelledby="preguntas" className="mt-16">
          <h2 id="preguntas" className="text-2xl font-black italic tracking-tight">
            {tL(lang, "Preguntas frecuentes", "Frequently asked questions")}
          </h2>
          <dl className="mt-6 grid gap-4 md:grid-cols-3">
            {faq.map((f) => (
              <div key={f.q} className="rounded-3xl border border-white/5 bg-white/[0.02] p-6">
                <dt className="font-semibold text-white">{f.q}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-gray-400">{f.a}</dd>
              </div>
            ))}
          </dl>
          <Link
            href="/faq"
            className={`mt-6 inline-flex rounded-lg text-sm font-semibold text-blue-300 underline-offset-4 hover:underline ${focusRing} focus-visible:outline-blue-400`}
          >
            {tL(lang, "Ver todas las preguntas frecuentes", "See all frequently asked questions")}
          </Link>
        </section>

        <footer className="mt-20 text-center text-xs text-gray-600">
          {tL(lang, "Operado por Nexus Flow · Fundador: Juan Sebastián Campos Malaver", "Operated by Nexus Flow · Founder: Juan Sebastián Campos Malaver")}
        </footer>
      </div>
    </main>
  );
}
