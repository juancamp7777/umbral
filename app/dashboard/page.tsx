"use client";

import Link from "next/link";
import { tL } from "@/lib/languages";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import { useWallet } from "@/context/WalletContext";
import { levelFor, formatEnergy, minXpForLevel } from "@/lib/levels";
import CommissionCard from "@/components/CommissionCard";

/**
 * 🏠 Mi panel: lo que abre "Mi panel" / "Mi nivel" en el menú.
 * Solo muestra datos reales de la cuenta: nivel, experiencia, energía y créditos de IA; y, si es
 * creador, su comisión con Umbral y los atajos a ventas, comunidades, CRM y mensajes.
 * Antes abría una pantalla de "Vínculo de identidad" con condiciones que no eran ciertas
 * ("tributo del 5%", "el capital se disolverá") y cifras inventadas (pérdidas, "integridad 94%",
 * miembros de toda la plataforma como si fueran del creador). Se quitaron.
 */

/** La Sección X se abre en el nivel 3 (Maestro). */
const SECTION_X_LEVEL = 3;

type Shortcut = { href: string; title: [string, string]; text: [string, string]; icon: string };

const CREATOR_LINKS: Shortcut[] = [
  { href: "/creator/dashboard", icon: "📈", title: ["Ventas y estadísticas", "Sales and stats"], text: ["Lo que vendiste y cómo va tu comunidad.", "What you sold and how your community is doing."] },
  { href: "/my-projects", icon: "🏘️", title: ["Mis comunidades", "My communities"], text: ["Tus comunidades y sus enlaces.", "Your communities and their links."] },
  { href: "/crm", icon: "📇", title: ["CRM", "CRM"], text: ["Tus contactos, por etapa.", "Your contacts, by stage."] },
  { href: "/inbox", icon: "💬", title: ["Mensajes", "Messages"], text: ["Lo que te escriben en el chat.", "What people write to you in the chat."] },
  { href: "/admin/benefits", icon: "🎁", title: ["Recompensas de creador", "Creator rewards"], text: ["Tu comisión baja mientras más vendes.", "Your fee goes down as you sell more."] },
  { href: "/creator/new-community", icon: "➕", title: ["Crear una comunidad", "Create a community"], text: ["Abre otra comunidad, gratis.", "Open another community, for free."] },
];

const MEMBER_LINKS: Shortcut[] = [
  { href: "/purchases", icon: "🧾", title: ["Mis compras", "My purchases"], text: ["Lo que pagaste, con su estado y referencia.", "What you paid for, with status and reference."] },
  { href: "/member/dashboard", icon: "👥", title: ["Donde participo", "Where I take part"], text: ["Las comunidades en las que estás.", "The communities you're part of."] },
  { href: "/explore", icon: "🧭", title: ["Explorar comunidades", "Explore communities"], text: ["Encuentra comunidades nuevas.", "Find new communities."] },
];

export default function DashboardPage() {
  const { user, isLoading, isCreator, isAdmin } = useAuth();
  const { lang } = useLang();
  const wallet = useWallet();

  if (isLoading) {
    return (
      <main className="min-h-screen grid place-items-center text-white/50 text-sm" aria-busy="true">
        {tL(lang, "Cargando tu panel…", "Loading your dashboard…")}
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen grid place-items-center px-4 text-center text-white">
        <div className="max-w-md">
          <h1 className="font-display text-3xl font-bold">{tL(lang, "Crea tu comunidad gratis", "Create your community for free")}</h1>
          <p className="text-white/60 mt-2">
            {tL(lang, "Con tu cuenta tienes tu panel: tu nivel, tus compras y, si creas una comunidad, tus ventas y clientes.", "With an account you get your dashboard: your level, your purchases and, if you create a community, your sales and clients.")}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="px-6 py-3 rounded-full font-bold text-white" style={{ background: "var(--brand, #7c3aed)" }}>
              {tL(lang, "Crear mi cuenta", "Create my account")}
            </Link>
            <Link href="/login" className="px-6 py-3 rounded-full font-bold border border-white/15 hover:bg-white/5">
              {tL(lang, "Ya tengo cuenta", "I already have an account")}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const level = levelFor(wallet.xp, lang);
  const sectionXOpen = isAdmin || level.level >= SECTION_X_LEVEL;
  const sectionXMin = minXpForLevel(SECTION_X_LEVEL);
  const sectionXName = levelFor(sectionXMin, lang).name;
  const missing = Math.max(0, sectionXMin - Math.floor(wallet.xp));

  const card = "rounded-3xl border border-white/10 bg-[#0b0a12]";
  const shortcutGrid = (items: Shortcut[]) => (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s) => (
        <Link
          key={s.href}
          href={s.href}
          className={`${card} p-5 hover:border-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 transition-colors`}
        >
          <p className="font-display text-lg font-bold">
            <span aria-hidden className="mr-2">{s.icon}</span>
            {tL(lang, s.title[0], s.title[1])}
          </p>
          <p className="text-sm text-white/55 mt-1">{tL(lang, s.text[0], s.text[1])}</p>
        </Link>
      ))}
    </div>
  );

  return (
    <main className="min-h-screen pt-24 pb-20 px-4 text-white">
      <div className="max-w-5xl mx-auto space-y-8">
        <header>
          <h1 className="font-display text-3xl md:text-4xl font-bold">{tL(lang, "Mi panel", "My dashboard")}</h1>
          <p className="text-white/55 mt-1">
            {isCreator
              ? tL(lang, "Tu nivel, tu comisión con Umbral y atajos a lo que más usas.", "Your level, your fee with Umbral and shortcuts to what you use most.")
              : tL(lang, "Tu nivel, tu energía y atajos a lo que más usas.", "Your level, your energy and shortcuts to what you use most.")}
          </p>
        </header>

        {/* Nivel y saldos reales de la billetera */}
        <section className={`${card} p-6`} aria-labelledby="level-title">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] text-white/50">{tL(lang, "Tu nivel", "Your level")}</p>
              <h2 id="level-title" className="font-display text-3xl font-bold mt-1">
                {tL(lang, "Nivel", "Level")} {level.level} · {level.name}
              </h2>
            </div>
            <dl className="grid grid-cols-3 gap-6 text-right">
              <div>
                <dt className="text-[12px] text-white/50">{tL(lang, "Experiencia", "Experience")}</dt>
                <dd className="font-display text-xl font-bold tabular-nums">{formatEnergy(wallet.xp, lang)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-white/50">{tL(lang, "Energía", "Energy")}</dt>
                <dd className="font-display text-xl font-bold tabular-nums">⚡ {formatEnergy(wallet.energy, lang)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-white/50">{tL(lang, "Créditos de IA", "AI credits")}</dt>
                <dd className="font-display text-xl font-bold tabular-nums">{formatEnergy(wallet.aiCredits, lang)}</dd>
              </div>
            </dl>
          </div>
          {level.next !== null ? (
            <>
              <div
                className="mt-5 h-2 rounded-full bg-white/10 overflow-hidden"
                role="progressbar"
                aria-label={tL(lang, "Avance al siguiente nivel", "Progress to next level")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(level.progress * 100)}
              >
                <div className="h-full rounded-full" style={{ width: `${Math.round(level.progress * 100)}%`, background: "var(--brand, #7c3aed)" }} />
              </div>
              <p className="mt-2 text-[13px] text-white/55">
                {tL(lang, "{x} de {n} de experiencia para el nivel {l}.", "{x} of {n} experience to reach level {l}.")
                  .replace("{x}", formatEnergy(wallet.xp, lang))
                  .replace("{n}", formatEnergy(level.next, lang))
                  .replace("{l}", String(level.level + 1))}
              </p>
            </>
          ) : (
            <p className="mt-4 text-[13px] text-white/55">{tL(lang, "Llegaste al nivel más alto.", "You reached the highest level.")}</p>
          )}
          <p className="mt-3 text-[13px] text-white/45">
            {tL(
              lang,
              "La experiencia sube con lo que haces: publicar, recibir me gusta, ir a clases en vivo, vender e invitar. Gastar energía no la baja.",
              "Experience grows with what you do: posting, getting likes, joining live classes, selling and inviting. Spending energy doesn't lower it.",
            )}
          </p>
        </section>

        {isCreator && (
          <section className="space-y-4" aria-labelledby="creator-title">
            <h2 id="creator-title" className="font-display text-xl font-bold">{tL(lang, "Tu comunidad", "Your community")}</h2>
            <CommissionCard lang={lang} />
            {shortcutGrid(CREATOR_LINKS)}
          </section>
        )}

        <section className="space-y-4" aria-labelledby="account-title">
          <h2 id="account-title" className="font-display text-xl font-bold">{tL(lang, "Tu cuenta", "Your account")}</h2>
          {shortcutGrid(MEMBER_LINKS)}
        </section>

        {/* Sección X: se abre por nivel (regla de siempre, ahora explicada con su condición real) */}
        <section className={`${card} p-6 flex flex-wrap items-center justify-between gap-4`} aria-labelledby="sx-title">
          <div>
            <h2 id="sx-title" className="font-display text-xl font-bold">
              <span aria-hidden className="mr-2">{sectionXOpen ? "⚡" : "🔒"}</span>
              {tL(lang, "Sección X", "Section X")}
            </h2>
            <p className="text-sm text-white/55 mt-1">
              {sectionXOpen
                ? tL(lang, "Ya la abriste: cómo se compara Umbral con otras plataformas.", "You unlocked it: how Umbral compares with other platforms.")
                : tL(lang, "Se abre en el nivel {l} ({name}). Te faltan {n} de experiencia.", "It opens at level {l} ({name}). You need {n} more experience.")
                    .replace("{l}", String(SECTION_X_LEVEL))
                    .replace("{name}", sectionXName)
                    .replace("{n}", formatEnergy(missing, lang))}
            </p>
          </div>
          {sectionXOpen && (
            <Link href="/seccionX" className="px-5 py-2.5 rounded-full font-bold text-white" style={{ background: "var(--brand, #7c3aed)" }}>
              {tL(lang, "Abrir Sección X", "Open Section X")}
            </Link>
          )}
        </section>
      </div>
    </main>
  );
}
