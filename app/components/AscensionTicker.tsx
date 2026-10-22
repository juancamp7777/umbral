"use client";
import { tL } from "@/lib/languages";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useOnlineNodes } from "@/lib/online-nodes";
import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";
import { useTenant } from "@/context/TenantContext";
import { MASTER_TENANT_ID } from "@/lib/tenant-constants";
import { levelFor, formatEnergy } from "@/lib/levels";

/**
 * 📈 Cintilla de Umbral (arriba en todas las páginas internas), estilo bursátil.
 * Pasa en bucle, en este orden:
 *  1. Lo tuyo (con sesión): nivel, energía, cuánto falta para subir, energía ganada hoy,
 *     clientes nuevos en MarketPredator, comisión pendiente y créditos de IA.
 *  2. El pulso de la red: nodos conectados ahora, nodos de caza, países del radar, miembros,
 *     comunidades, la comunidad más activa, recursos, publicaciones, ventas y la próxima clase.
 *     Los números llevan ▲ con lo nuevo (hoy o esta semana) y se destacan cuando cambian.
 *  3. Lo que acaba de pasar: gente que se une, comunidades y recursos nuevos, logros. Lo que
 *     entra en vivo aparece destacado en negro.
 *  4. Las frases de Umbral, con datos reales: el protocolo de sincronía, los clientes potenciales
 *     del radar que nadie contactó todavía y las rotaciones de gracia (7 días si un pago falla).
 * En una marca blanca solo muestra lo de esa marca (y nada de MarketPredator).
 * Las cifras se refrescan cada minuto y se pausan con la pestaña oculta.
 */

interface AscensionTickerProps {
  lang: string;
}

type LiveEvent = { id: string; type: string; payload: any; at: string };
type Pulse = {
  comunidades?: number;
  comunidades_semana?: number;
  miembros?: number;
  miembros_semana?: number;
  recursos?: number;
  recursos_hoy?: number;
  publicaciones_hoy?: number;
  nodos_de_caza?: number;
  nodos_de_caza_hoy?: number;
  paises_caza?: number;
  ventas_semana?: number;
  /** Clientes potenciales del radar que su dueño aún no contactó (solo Umbral). */
  sin_contactar?: number;
  /** Personas cuya suscripción venció hace menos de 7 días (están en sus rotaciones de gracia). */
  en_gracia?: number;
  top_comunidad?: string | null;
  proxima_clase?: { titulo?: string; comunidad?: string; at?: string } | null;
};
type Mine = { leads_nuevos?: number; comision_pendiente?: number; energia_hoy?: number };
type Item = { key: string; text: string; delta?: number };

const PUBLIC_EVENTS = ["NUEVO_MIEMBRO", "NUEVO_RECURSO", "NUEVO_LOGRO", "NUEVA_COMUNIDAD"];
/** Eventos de los últimos días al cargar (los más viejos no se muestran como "en vivo"). */
const RECENT_DAYS = 7;
const REFRESH_MS = 60_000;
/** Cuánto se destaca un número que acaba de cambiar. */
const CHANGED_MS = 8_000;

function upper(v: unknown, max = 40): string {
  return String(v || "").slice(0, max).toUpperCase();
}

function n(v: unknown): number {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

function eventText(e: LiveEvent, lang: string): string {
  const p = e.payload || {};
  if (e.type === "NUEVO_MIEMBRO") {
    return tL(lang, "🟢 NUEVO NODO: {u} SE UNIÓ A LA RED", "🟢 NEW NODE: {u} JOINED THE NETWORK").replace("{u}", upper(p.usuario) || "—");
  }
  if (e.type === "NUEVA_COMUNIDAD") {
    return tL(lang, "🏘️ NUEVA COMUNIDAD: {t}", "🏘️ NEW COMMUNITY: {t}").replace("{t}", upper(p.titulo, 50));
  }
  if (e.type === "NUEVO_RECURSO") {
    return tL(lang, "📚 NUEVO RECURSO EN {c}: {t}", "📚 NEW RESOURCE IN {c}: {t}").replace("{c}", upper(p.comunidad) || "UMBRAL").replace("{t}", upper(p.titulo, 60));
  }
  if (e.type === "NUEVO_LOGRO") {
    return tL(lang, "🏆 {u} DESBLOQUEÓ {l}", "🏆 {u} UNLOCKED {l}").replace("{u}", upper(p.usuario) || "—").replace("{l}", `${p.icono ? `${p.icono} ` : ""}${upper(p.logro)}`);
  }
  if (e.type === "EXECUTION_DRIFT") {
    const shortId = String(p.user_id || "").slice(0, 5);
    return tL(lang, "📉 NODO [{id}] PERDIENDO CAPITAL // JITTER: {j}ms // ESTADO: DISIPACIÓN", "📉 NODE [{id}] LOSING CAPITAL // JITTER: {j}ms // STATUS: DRIFTING")
      .replace("{id}", shortId)
      .replace("{j}", String(p.jitter_ms ?? ""));
  }
  if (e.type === "NODE_LOCKDOWN") {
    const shortId = String(p.user_id || "").slice(0, 5);
    return tL(lang, "🚨 ALERTA CRÍTICA: NODO [{id}] BLOQUEADO // MOTIVO: {r} // RE-SINCRO: 60MIN", "🚨 CRITICAL ALERT: NODE [{id}] LOCKED // REASON: {r} // RE-SYNC: 60MIN")
      .replace("{id}", shortId)
      .replace("{r}", upper(p.reason));
  }
  return tL(lang, "⚠️ SISTEMA: {e}", "⚠️ SYSTEM: {e}").replace("{e}", upper(e.type));
}

function classWhen(at: string | undefined, lang: string): string {
  const t = Date.parse(String(at || ""));
  if (!Number.isFinite(t)) return "";
  const mins = Math.round((t - Date.now()) / 60_000);
  if (mins <= 0) return tL(lang, "EN VIVO AHORA", "LIVE NOW");
  if (mins < 60) return tL(lang, "EN {m} MIN", "IN {m} MIN").replace("{m}", String(mins));
  try {
    return new Intl.DateTimeFormat(lang === "es" ? "es-CO" : lang || "en", { weekday: "short", hour: "numeric", minute: "2-digit" }).format(new Date(t)).toUpperCase();
  } catch {
    return "";
  }
}

export default function AscensionTicker({ lang }: AscensionTickerProps) {
  const { user, hasPredator, isLoading } = useAuth();
  const wallet = useWallet();
  const tenant = useTenant();
  const isMaster = !tenant || tenant.id === MASTER_TENANT_ID;
  const tenantId = isMaster ? null : tenant?.id || null;
  const nodes = useOnlineNodes();

  const [pulse, setPulse] = useState<Pulse | null>(null);
  const [mine, setMine] = useState<Mine | null>(null);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [flash, setFlash] = useState<LiveEvent | null>(null);
  const [isWarning, setIsWarning] = useState(false); // <--- Control de Alerta
  const [changed, setChanged] = useState<Record<string, number>>({});
  const previous = useRef<Record<string, number>>({});

  // Pulso de la red y lo de quien mira: cada minuto, en pausa con la pestaña oculta.
  useEffect(() => {
    if (isLoading) return; // se espera a saber si hay sesión: una sola carga inicial
    let alive = true;
    const load = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      supabase.rpc("network_pulse", { p_tenant: tenantId }).then(({ data }) => {
        if (alive && data) setPulse(data as Pulse);
      });
      if (user) {
        supabase.rpc("my_ticker_stats").then(({ data }) => {
          if (alive && data) setMine(data as Mine);
        });
      }
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    const onVisible = () => {
      if (!document.hidden) load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [tenantId, user?.id, isLoading]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lo último que pasó en la red + lo que entra en vivo
  useEffect(() => {
    let alive = true;
    const ofThisBrand = (payload: any) => isMaster || String(payload?.tenant_id || "") === String(tenantId || "");
    const since = new Date(Date.now() - RECENT_DAYS * 864e5).toISOString();
    supabase
      .from("system_logs")
      .select("id, event_type, payload, created_at")
      .in("event_type", PUBLIC_EVENTS)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data }) => {
        if (!alive || !data) return;
        setEvents(
          data
            .filter((r: any) => ofThisBrand(r.payload))
            .slice(0, 8)
            .map((r: any) => ({ id: r.id, type: r.event_type, payload: r.payload, at: r.created_at })),
        );
      });

    let clearTimer: ReturnType<typeof setTimeout> | null = null;
    const channel = supabase
      .channel("system_changes")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "system_logs" }, (payload) => {
        const row: any = payload.new || {};
        const ev: LiveEvent = { id: String(row.id || Date.now()), type: String(row.event_type || ""), payload: row.payload, at: String(row.created_at || "") };
        if (PUBLIC_EVENTS.includes(ev.type) && !ofThisBrand(ev.payload)) return;
        const isLockdown = ev.type === "NODE_LOCKDOWN";
        if (PUBLIC_EVENTS.includes(ev.type)) setEvents((prev) => [ev, ...prev.filter((x) => x.id !== ev.id)].slice(0, 8));
        setFlash(ev);
        if (isLockdown) setIsWarning(true); // <--- DISPARO DE ALERTA VISUAL
        if (clearTimer) clearTimeout(clearTimer);
        clearTimer = setTimeout(
          () => {
            setFlash(null);
            setIsWarning(false); // <--- RESET DE ESTÉTICA
          },
          isLockdown ? 30000 : 15000,
        );
      })
      .subscribe();

    return () => {
      alive = false;
      if (clearTimer) clearTimeout(clearTimer);
      supabase.removeChannel(channel);
    };
  }, [isMaster, tenantId]);

  const online = Math.max(1, nodes.length);
  const level = levelFor(wallet.xp, lang);

  // Números que cambian: se destacan unos segundos, como en la bolsa.
  const watched: Record<string, number> = {
    online,
    hunting: n(pulse?.nodos_de_caza),
    members: n(pulse?.miembros),
    communities: n(pulse?.comunidades),
    resources: n(pulse?.recursos),
    leads: n(mine?.leads_nuevos),
    unclaimed: n(pulse?.sin_contactar),
    energy: n(wallet.energy),
  };
  const watchedKey = JSON.stringify(watched);
  useEffect(() => {
    const now = Date.now();
    const next: Record<string, number> = {};
    for (const [k, v] of Object.entries(watched)) {
      const before = previous.current[k];
      if (before !== undefined && before !== v) next[k] = now;
    }
    previous.current = { ...watched };
    if (Object.keys(next).length) {
      setChanged((c) => ({ ...c, ...next }));
      const t = setTimeout(() => setChanged((c) => Object.fromEntries(Object.entries(c).filter(([, at]) => Date.now() - at < CHANGED_MS))), CHANGED_MS + 50);
      return () => clearTimeout(t);
    }
  }, [watchedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const items: Item[] = [];
  // 1. Lo tuyo
  if (user) {
    items.push({ key: "level", text: `👤 ${tL(lang, "TU NIVEL", "YOUR LEVEL")} ${level.level} · ${upper(level.name)} · ⚡${formatEnergy(wallet.energy, lang)}` });
    if (level.next !== null) {
      items.push({
        key: "next",
        text: `📈 ${tL(lang, "TE FALTAN {x} PARA EL NIVEL {l}", "{x} TO GO FOR LEVEL {l}")
          .replace("{x}", formatEnergy(Math.max(0, level.next - Math.floor(wallet.xp)), lang))
          .replace("{l}", String(level.level + 1))}`,
      });
    }
    if (mine) {
      items.push(
        n(mine.energia_hoy) > 0
          ? { key: "today", text: `🔥 ${tL(lang, "HOY GANASTE +{e}⚡", "TODAY YOU EARNED +{e}⚡").replace("{e}", formatEnergy(n(mine.energia_hoy), lang))}` }
          : { key: "today", text: `🔥 ${tL(lang, "HOY AÚN NO GANAS ENERGÍA: PUBLICA, COMENTA O ENTRA A UNA CLASE", "NO ENERGY EARNED YET TODAY: POST, COMMENT OR JOIN A CLASS")}` },
      );
      if (isMaster && hasPredator && n(mine.leads_nuevos) > 0) {
        items.push({ key: "leads", text: `🧲 ${tL(lang, "TIENES {n} CLIENTES NUEVOS EN MARKETPREDATOR", "YOU HAVE {n} NEW PROSPECTS IN MARKETPREDATOR").replace("{n}", String(n(mine.leads_nuevos)))}` });
      }
      if (n(mine.comision_pendiente) > 0) {
        items.push({ key: "fee", text: `💸 ${tL(lang, "COMISIÓN PENDIENTE CON UMBRAL: ${x}", "PENDING FEE WITH UMBRAL: ${x}").replace("{x}", n(mine.comision_pendiente).toFixed(2))}` });
      }
    }
    if (n(wallet.aiCredits) > 0) items.push({ key: "credits", text: `🤖 ${tL(lang, "CRÉDITOS DE IA", "AI CREDITS")}: ${formatEnergy(wallet.aiCredits, lang)}` });
  }
  // 2. El pulso de la red
  items.push({ key: "online", text: `🟢 ${tL(lang, "NODOS CONECTADOS", "NODES ONLINE")}: ${online}` });
  if (pulse) {
    if (isMaster && n(pulse.nodos_de_caza) > 0) {
      items.push({ key: "hunting", text: `🎯 ${tL(lang, "NODOS DE CAZA", "HUNTING NODES")}: ${n(pulse.nodos_de_caza)}`, delta: n(pulse.nodos_de_caza_hoy) });
      if (n(pulse.paises_caza) > 0) items.push({ key: "countries", text: `🌍 ${tL(lang, "PAÍSES EN EL RADAR", "COUNTRIES ON THE RADAR")}: ${n(pulse.paises_caza)}` });
    }
    if (n(pulse.miembros) > 0) items.push({ key: "members", text: `👥 ${tL(lang, "MIEMBROS EN LA RED", "MEMBERS IN THE NETWORK")}: ${n(pulse.miembros)}`, delta: n(pulse.miembros_semana) });
    if (n(pulse.comunidades) > 0) items.push({ key: "communities", text: `🏘️ ${tL(lang, "COMUNIDADES ACTIVAS", "ACTIVE COMMUNITIES")}: ${n(pulse.comunidades)}`, delta: n(pulse.comunidades_semana) });
    if (pulse.top_comunidad) items.push({ key: "top", text: `🔥 ${tL(lang, "COMUNIDAD MÁS ACTIVA DE LA SEMANA", "MOST ACTIVE COMMUNITY THIS WEEK")}: ${upper(pulse.top_comunidad)}` });
    if (n(pulse.recursos) > 0) items.push({ key: "resources", text: `📚 ${tL(lang, "RECURSOS PUBLICADOS", "RESOURCES PUBLISHED")}: ${n(pulse.recursos)}`, delta: n(pulse.recursos_hoy) });
    if (n(pulse.publicaciones_hoy) > 0) items.push({ key: "posts", text: `💬 ${tL(lang, "PUBLICACIONES HOY", "POSTS TODAY")}: ${n(pulse.publicaciones_hoy)}` });
    if (n(pulse.ventas_semana) > 0) items.push({ key: "sales", text: `🛒 ${tL(lang, "VENTAS ESTA SEMANA", "SALES THIS WEEK")}: ${n(pulse.ventas_semana)}` });
    if (pulse.proxima_clase?.titulo) {
      items.push({
        key: "class",
        text: `🎓 ${tL(lang, "PRÓXIMA CLASE", "NEXT CLASS")}: ${upper(pulse.proxima_clase.titulo, 60)} (${upper(pulse.proxima_clase.comunidad)}) · ${classWhen(pulse.proxima_clase.at, lang)}`,
      });
    }
  }
  // 3. Lo que acaba de pasar
  for (const e of events) items.push({ key: `ev-${e.id}`, text: eventText(e, lang) });
  // 4. Las frases de Umbral, con datos reales
  items.push({ key: "phrase-sync", text: tL(lang, "PROTOCOLO DE SINCRONÍA: NIVEL DE RED 1.8.4", "SYNCHRONY PROTOCOL: NETWORK LEVEL 1.8.4") });
  const unclaimed = n(pulse?.sin_contactar);
  if (isMaster && unclaimed > 0) {
    items.push({
      key: "unclaimed",
      text:
        unclaimed === 1
          ? tL(lang, "ALERTA: 1 CLIENTE POTENCIAL SIN CONTACTAR EN EL RADAR", "ALERT: 1 PROSPECT NOT CONTACTED YET ON THE RADAR")
          : tL(lang, "ALERTA: {n} CLIENTES POTENCIALES SIN CONTACTAR EN EL RADAR", "ALERT: {n} PROSPECTS NOT CONTACTED YET ON THE RADAR").replace("{n}", String(unclaimed)),
    });
  }
  const inGrace = n(pulse?.en_gracia);
  items.push({
    key: "grace",
    text:
      inGrace === 0
        ? tL(lang, "SISTEMA: 7 ROTACIONES DE GRACIA SI UN PAGO FALLA", "SYSTEM: 7 GRACE ROTATIONS IF A PAYMENT FAILS")
        : inGrace === 1
          ? tL(lang, "SISTEMA: 1 NODO EN SUS 7 ROTACIONES DE GRACIA", "SYSTEM: 1 NODE ON ITS 7 GRACE ROTATIONS")
          : tL(lang, "SISTEMA: {n} NODOS EN SUS 7 ROTACIONES DE GRACIA", "SYSTEM: {n} NODES ON THEIR 7 GRACE ROTATIONS").replace("{n}", String(inGrace)),
  });

  const flashText = flash ? eventText(flash, lang) : null;
  const brandName = isMaster ? "Umbral" : tenant?.name || "Umbral";

  return (
    <div
      className={`w-full overflow-hidden h-7 flex items-center border-b border-white/10 select-none pointer-events-none sticky top-0 z-[60] transition-colors duration-500 ${isWarning ? "bg-red-900 animate-pulse" : "bg-blue-600"}`}
      role="marquee"
      aria-label={tL(lang, "Actividad de la red {b}", "{b} network activity").replace("{b}", brandName)}
    >
      {/* La velocidad se ajusta al largo del contenido para que siempre se pueda leer. */}
      <div className="flex whitespace-nowrap animate-ticker" style={{ animationDuration: `${Math.max(40, (items.length + (flashText ? 1 : 0)) * 7)}s` }}>
        {/* 6 REPETICIONES PARA EL BUCLE INFINITO */}
        {[...Array(6)].map((_, groupIndex) => (
          <div key={groupIndex} className="flex items-center" aria-hidden={groupIndex > 0}>
            {flashText && (
              <div className="flex items-center">
                <span className="text-white font-[1000] text-[9px] uppercase tracking-[0.3em] px-10 bg-black py-1">{flashText}</span>
                <span className="text-white/30 font-black italic">//</span>
              </div>
            )}

            {items.map((item) => {
              const hot = changed[item.key] !== undefined;
              return (
                <div key={`${groupIndex}-${item.key}`} className="flex items-center">
                  <span
                    className={`font-[1000] text-[9px] uppercase tracking-[0.3em] px-10 transition-colors duration-500 ${hot ? "text-white bg-black py-1" : "text-black"}`}
                  >
                    {item.text}
                    {item.delta ? <span className="ml-2 text-white">▲{item.delta}</span> : null}
                  </span>
                  <span className="text-white/30 font-black italic">//</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <style jsx>{`
        @keyframes ticker {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.33%);
          }
        }
        .animate-ticker {
          display: flex;
          animation: ticker 40s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-ticker {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
