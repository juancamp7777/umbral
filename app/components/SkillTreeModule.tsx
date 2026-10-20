"use client";
import { tL } from "@/lib/languages";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabaseClient";
import { useWallet } from "../context/WalletContext";
import { levelFor, formatEnergy, COUNCIL_LEVEL } from "../lib/levels";

/**
 * 🎯 MISIONES — la gamificación de Umbral con datos reales.
 * Nivel = XP (energía ganada con acciones reales, nunca baja).
 * Misiones de hoy = los mismos topes diarios que aplica el servidor al pagar energía.
 * Medallas = sync_my_badges (las entrega y paga +25⚡ cuando se cumplen).
 */

const LADDER = [
  { min: 0, es: "Iniciado", en: "Initiate" },
  { min: 100, es: "Guardián", en: "Guardian" },
  { min: 500, es: "Maestro", en: "Master" },
  { min: 1000, es: "Soberano", en: "Sovereign" },
  { min: 2000, es: "Arquitecto", en: "Architect" },
  { min: 5000, es: "Leviatán", en: "Leviathan" },
  { min: 10000, es: "Oráculo", en: "Oracle" },
  { min: 20000, es: "Singularidad", en: "Singularity" },
];

type Today = { post: number; comment: number; like_received: number; live_class: number; focus: number; referral: number; resets_at?: string };
type Badge = {
  code: string;
  icon: string;
  name_es: string;
  name_en: string;
  desc_es: string;
  desc_en: string;
  goal: number;
  earned_at: string | null;
  progress: number;
};

function Ring({ value, size = 168 }: { value: number; size?: number }) {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} fill="none" />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke="url(#ringGrad)"
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{ strokeDashoffset: c * (1 - Math.max(0.02, value)) }}
        transition={{ duration: 1.2, ease: [0.2, 0.8, 0.2, 1] }}
      />
      <defs>
        <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style={{ stopColor: "rgb(var(--brand-400))" }} />
          <stop offset="100%" stopColor="#fbbf24" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function Ticks({ done, total }: { done: number; total: number }) {
  return (
    <div className="flex gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={`h-2 flex-1 rounded-full ${i < done ? "bg-amber-400" : "bg-white/10"}`} />
      ))}
    </div>
  );
}

export default function SkillTreeModule({ lang, user, onGo, onStartFocus, isFocusActive, onInvite }: any) {
  const wallet = useWallet();
  const [today, setToday] = useState<Today | null>(null);
  const [badges, setBadges] = useState<Badge[] | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    if (!user) return;
    const [m, b] = await Promise.all([supabase.rpc("my_missions_today"), supabase.rpc("sync_my_badges")]);
    if (!m.error && m.data) setToday(m.data as Today);
    else setToday({ post: 0, comment: 0, like_received: 0, live_class: 0, focus: 0, referral: 0 });
    if (!b.error && Array.isArray(b.data)) {
      setBadges(b.data as Badge[]);
      // sync_my_badges pudo entregar medallas nuevas (+25⚡): refrescamos la billetera.
      if ((b.data as Badge[]).some((x) => x.earned_at && Date.now() - new Date(x.earned_at).getTime() < 15000)) wallet.refresh();
    } else setBadges([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  // Se refresca cuando cambia la energía (alguien te dio like, terminaste enfoque, etc.)
  useEffect(() => {
    if (!user || !wallet.loaded) return;
    const id = setTimeout(load, 600);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet.xp]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const xp = Number(wallet.xp || 0);
  const lv = levelFor(xp, lang);
  const nextName = LADDER[lv.level] ? tL(lang, LADDER[lv.level].es, LADDER[lv.level].en) : null;

  const missions = useMemo(() => {
    const t = today || { post: 0, comment: 0, like_received: 0, live_class: 0, focus: 0, referral: 0 };
    return [
      {
        key: "post",
        icon: "✍️",
        title: tL(lang, "Publica en la comunidad", "Post in the community"),
        rule: tL(lang, "+10⚡ por publicación · hasta 3 al día", "+10⚡ per post · up to 3 a day"),
        earned: t.post,
        cap: 30,
        ticks: 3,
        cta: tL(lang, "Publicar", "Post"),
        go: () => onGo?.("feed"),
      },
      {
        key: "live",
        icon: "🎧",
        title: tL(lang, "Entra a una clase en vivo", "Join a live class"),
        rule: tL(lang, "+50⚡ al quedarte 10 minutos o más", "+50⚡ when you stay 10 minutes or more"),
        earned: t.live_class,
        cap: 50,
        ticks: 1,
        cta: tL(lang, "Ir a la sala", "Go to the room"),
        go: () => onGo?.("comms"),
      },
      {
        key: "focus",
        icon: "⏱️",
        title: tL(lang, "Trabaja en Modo Enfoque", "Work in Focus Mode"),
        rule: tL(lang, "+1⚡ por minuto · hasta 120 al día", "+1⚡ per minute · up to 120 a day"),
        earned: t.focus,
        cap: 120,
        ticks: 0,
        cta: isFocusActive ? tL(lang, "En curso…", "Running…") : tL(lang, "Empezar", "Start"),
        disabled: !!isFocusActive,
        go: () => onStartFocus?.(),
      },
      {
        key: "comment",
        icon: "💬",
        title: tL(lang, "Comenta y ayuda a otros", "Comment and help others"),
        rule: tL(lang, "+2⚡ por comentario · hasta 10 al día", "+2⚡ per comment · up to 10 a day"),
        earned: t.comment,
        cap: 20,
        ticks: 10,
        cta: tL(lang, "Ver publicaciones", "See posts"),
        go: () => onGo?.("feed"),
      },
      {
        key: "likes",
        icon: "❤️",
        title: tL(lang, "Recibe likes", "Get likes"),
        rule: tL(lang, "+10⚡ por cada like de otra persona · hasta 200 al día", "+10⚡ per like from someone else · up to 200 a day"),
        earned: t.like_received,
        cap: 200,
        ticks: 0,
        cta: tL(lang, "Publicar algo útil", "Post something useful"),
        go: () => onGo?.("feed"),
      },
      {
        key: "invite",
        icon: "🤝",
        title: tL(lang, "Invita a alguien", "Invite someone"),
        rule: tL(lang, "+100⚡ para ti y +50⚡ para quien llega, cuando participa", "+100⚡ for you and +50⚡ for them, once they take part"),
        earned: t.referral,
        cap: 0,
        ticks: 0,
        cta: tL(lang, "Copiar mi enlace", "Copy my link"),
        go: () => onInvite?.(),
      },
    ];
  }, [today, lang, isFocusActive, onGo, onStartFocus, onInvite]);

  const dayEarned = missions.reduce((a, m) => a + Number(m.earned || 0), 0);
  const dayMax = 30 + 50 + 120 + 20 + 200;
  const resetIn = useMemo(() => {
    if (!today?.resets_at) return null;
    const ms = new Date(today.resets_at).getTime() - now;
    if (ms <= 0) return null;
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    return h > 0 ? `${h} h ${m} min` : `${m} min`;
  }, [today?.resets_at, now]);

  const earnedBadges = (badges || []).filter((b) => b.earned_at).length;

  if (!user) {
    return (
      <section className="rounded-3xl border border-dashed border-white/10 p-12 text-center">
        <p className="text-4xl">🎯</p>
        <p className="mt-3 font-display text-xl font-bold text-white">{tL(lang, "Misiones", "Missions")}</p>
        <p className="mt-1 text-sm text-gray-400">
          {tL(lang, "Inicia sesión para ganar energía, subir de nivel y desbloquear medallas.", "Sign in to earn energy, level up and unlock medals.")}
        </p>
      </section>
    );
  }

  return (
    <section className="animate-in fade-in duration-500 space-y-10">
      {/* ── NIVEL ─────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#0b0b0f] p-6 md:p-10">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full opacity-40 blur-3xl"
          style={{ background: "radial-gradient(circle, rgb(var(--brand-600)) 0%, transparent 70%)" }}
        />
        <div className="relative flex flex-col gap-8 md:flex-row md:items-center">
          <div className="relative mx-auto shrink-0 md:mx-0">
            <Ring value={lv.progress} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[12px] font-medium text-gray-400">{tL(lang, "Nivel", "Level")}</span>
              <span className="font-display text-6xl font-extrabold leading-none text-white">{lv.level}</span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-display text-4xl font-extrabold text-white md:text-5xl">{lv.name}</h2>
            <p className="mt-2 text-base text-gray-300">
              <span className="font-semibold text-white">{formatEnergy(xp, lang)} XP</span>
              {lv.next ? (
                <>
                  {" · "}
                  {tL(lang, "te faltan {n} para {name}", "{n} to go for {name}")
                    .replace("{n}", formatEnergy(lv.next - xp, lang))
                    .replace("{name}", nextName || "")}
                </>
              ) : (
                <> · {tL(lang, "llegaste al nivel máximo", "you reached the top level")}</>
              )}
            </p>

            {/* Escalera de niveles */}
            <div className="mt-6 grid grid-cols-8 gap-1.5" role="list" aria-label={tL(lang, "Niveles", "Levels")}>
              {LADDER.map((s, i) => {
                const n = i + 1;
                const passed = n < lv.level;
                const current = n === lv.level;
                return (
                  <div key={s.min} role="listitem" title={`${n}. ${tL(lang, s.es, s.en)} · ${formatEnergy(s.min, lang)} XP`}>
                    <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full ${n >= COUNCIL_LEVEL ? "bg-amber-400" : "bg-blue-500"}`}
                        style={{ width: passed ? "100%" : current ? `${Math.max(6, lv.progress * 100)}%` : "0%" }}
                      />
                    </div>
                    <p className={`mt-1.5 hidden truncate text-[11px] sm:block ${current ? "font-semibold text-white" : "text-gray-600"}`}>
                      {tL(lang, s.es, s.en)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <span className="rounded-full bg-amber-400/10 px-3 py-1.5 font-medium text-amber-300">
                ⚡ {formatEnergy(wallet.energy, lang)} {tL(lang, "para gastar", "to spend")}
              </span>
              <span className="rounded-full bg-white/5 px-3 py-1.5 text-gray-300">
                🏅 {earnedBadges}/{(badges || []).length || 7} {tL(lang, "medallas", "medals")}
              </span>
              {lv.level < COUNCIL_LEVEL ? (
                <span className="rounded-full bg-white/5 px-3 py-1.5 text-gray-400">
                  🏛️ {tL(lang, "El Consejo se abre en el nivel {n}", "The Council opens at level {n}").replace("{n}", String(COUNCIL_LEVEL))}
                </span>
              ) : (
                <span className="rounded-full bg-amber-400/10 px-3 py-1.5 text-amber-300">🏛️ {tL(lang, "Tienes acceso al Consejo", "You have Council access")}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── MISIONES DE HOY ───────────────────────────────── */}
      <div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-bold text-white">{tL(lang, "Misiones de hoy", "Today's missions")}</h3>
            <p className="mt-1 text-sm text-gray-400">
              {tL(lang, "Ganaste {a} de {b}⚡ posibles hoy", "You earned {a} of {b}⚡ possible today")
                .replace("{a}", formatEnergy(dayEarned, lang))
                .replace("{b}", formatEnergy(dayMax, lang))}
              {resetIn && <> · {tL(lang, "se reinician en {t}", "reset in {t}").replace("{t}", resetIn)}</>}
            </p>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10 sm:w-56">
            <div className="h-full rounded-full bg-amber-400 transition-all duration-700" style={{ width: `${Math.min(100, (dayEarned / dayMax) * 100)}%` }} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {missions.map((m) => {
            const done = m.cap > 0 && m.earned >= m.cap;
            const per = m.ticks > 0 ? m.cap / m.ticks : 0;
            return (
              <div
                key={m.key}
                className={`flex flex-col rounded-3xl border p-5 transition ${
                  done ? "border-emerald-500/30 bg-emerald-500/[0.04]" : "border-white/10 bg-[#0b0b0f] hover:border-white/20"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${done ? "bg-emerald-500/15" : "bg-white/5"}`}>
                    {done ? "✅" : m.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base font-bold text-white">{m.title}</p>
                    <p className="mt-0.5 text-[13px] text-gray-400">{m.rule}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold ${done ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-400/10 text-amber-300"}`}>
                    {m.cap > 0 ? `${formatEnergy(m.earned, lang)}/${formatEnergy(m.cap, lang)}⚡` : `+${formatEnergy(m.earned, lang)}⚡`}
                  </span>
                </div>

                <div className="mt-4">
                  {m.cap > 0 && m.ticks > 0 && m.ticks <= 10 ? (
                    <Ticks done={Math.min(m.ticks, Math.floor(m.earned / per))} total={m.ticks} />
                  ) : m.cap > 0 ? (
                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-amber-400 transition-all duration-700" style={{ width: `${Math.min(100, (m.earned / m.cap) * 100)}%` }} />
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="text-[13px] text-gray-500">
                    {done
                      ? tL(lang, "Completada por hoy", "Done for today")
                      : m.cap > 0
                        ? tL(lang, "Quedan {n}⚡ por ganar", "{n}⚡ left to earn").replace("{n}", formatEnergy(m.cap - m.earned, lang))
                        : tL(lang, "Sin límite diario", "No daily limit")}
                  </span>
                  {!done && (
                    <button
                      type="button"
                      onClick={m.go}
                      disabled={m.disabled}
                      className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-gray-200 disabled:cursor-default disabled:bg-white/10 disabled:text-gray-400"
                    >
                      {m.cta}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── MEDALLAS ──────────────────────────────────────── */}
      <div>
        <div className="mb-4">
          <h3 className="font-display text-2xl font-bold text-white">{tL(lang, "Medallas", "Medals")}</h3>
          <p className="mt-1 text-sm text-gray-400">
            {tL(lang, "Cada medalla te da +25⚡ al desbloquearla. Son tuyas para siempre.", "Each medal gives you +25⚡ when unlocked. They're yours forever.")}
          </p>
        </div>

        {badges === null ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-3xl border border-white/5 bg-white/[0.03]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {badges.map((b) => {
              const got = !!b.earned_at;
              const prog = Math.min(b.goal, Number(b.progress || 0));
              const isTime = b.code === "enfocado";
              return (
                <div
                  key={b.code}
                  className={`flex flex-col items-center rounded-3xl border p-5 text-center ${
                    got ? "border-amber-400/30 bg-gradient-to-b from-amber-400/[0.08] to-transparent" : "border-white/10 bg-[#0b0b0f]"
                  }`}
                >
                  <div className={`flex h-16 w-16 items-center justify-center rounded-full text-3xl ${got ? "bg-amber-400/15" : "bg-white/5 grayscale opacity-40"}`}>
                    {b.icon}
                  </div>
                  <p className={`mt-3 font-display text-[15px] font-bold ${got ? "text-white" : "text-gray-300"}`}>{tL(lang, b.name_es, b.name_en)}</p>
                  <p className="mt-1 text-[12px] leading-snug text-gray-500">{tL(lang, b.desc_es, b.desc_en)}</p>
                  {got ? (
                    <p className="mt-3 text-[12px] font-medium text-amber-300">
                      ✓ {new Date(b.earned_at as string).toLocaleDateString(lang === "en" ? "en-US" : "es-CO", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  ) : (
                    <div className="mt-3 w-full">
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-blue-500" style={{ width: `${(prog / b.goal) * 100}%` }} />
                      </div>
                      <p className="mt-1.5 text-[11px] text-gray-500">
                        {isTime
                          ? `${Math.floor(prog / 60)} / ${Math.floor(b.goal / 60)} h`
                          : `${formatEnergy(prog, lang)} / ${formatEnergy(b.goal, lang)}`}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
