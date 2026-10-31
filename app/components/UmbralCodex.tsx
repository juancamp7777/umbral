"use client";
import { tL } from "@/lib/languages";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import { useTenant } from "../context/TenantContext";
import { MASTER_TENANT_ID } from "@/lib/tenant-constants";

/**
 * 🛰️ CODEX: la ventanita tipo terminal de abajo a la izquierda.
 * - Al entrar a una página dice, en una línea, qué hay ahí.
 * - Al tocar una pestaña de la comunidad o un botón conocido (pagar, usar energía, modo enfoque,
 *   descargar, salir) dice qué es o qué hace; a los 6 segundos vuelve a lo de la página.
 * - Se minimiza sola a los 12 segundos; un clic (o Enter) la abre o la cierra.
 * Todo lo que dice es cierto: describe la página o la acción. Nunca anuncia escaneos, cifrados
 * ni procesos que no ocurren.
 * Queda por debajo de los diálogos y del chat (z-40): nunca tapa una ventana abierta. En el
 * celular va un poco más arriba para no chocar con el botón del chat de UBRL.
 * Las pestañas de la comunidad se reconocen por `data-codex-tab` (su texto cambia con el idioma
 * y se repite en otras partes); los botones, por su texto traducido.
 */

const ACTION_MS = 6_000;
const MINIMIZE_MS = 12_000;
/** Las pestañas de una comunidad llegan con sus datos: se buscan unas veces al entrar. */
const COMMUNITY_CHECKS_MS = [800, 2_500, 6_000];

/** Todo lo que no sea letra, número, espacio o "$" (emojis, iconos, signos). */
const NOT_TEXT = new RegExp("[^\\p{L}\\p{N}\\s$]", "gu");

/** Texto comparable de un botón: mayúsculas, sin emojis ni signos, espacios simples. */
function clean(s: string): string {
  return s
    .replace(NOT_TEXT, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function pageBriefing(path: string, lang: string, brand: string, isCommunity: boolean): string {
  if (isCommunity) return tL(lang, "COMUNIDAD: Toca una pestaña y te digo qué hay ahí.", "COMMUNITY: Tap a tab and I'll tell you what's there.");
  const [first = "", second = ""] = path.split("/").filter(Boolean);
  switch (first) {
    case "explore":
      return tL(lang, "EXPLORAR: Comunidades abiertas para unirte.", "EXPLORE: Open communities you can join.");
    case "predator":
      return tL(lang, "MARKETPREDATOR: Gente que está pidiendo ayuda con lo que tú vendes.", "MARKETPREDATOR: People asking for help with what you sell.");
    case "dashboard":
      return tL(lang, "MI PANEL: Tu nivel, tu energía y tus atajos.", "MY PANEL: Your level, your energy and your shortcuts.");
    case "member":
      return tL(lang, "PANEL DE MIEMBRO: Tu energía, tus comunidades y lo que desbloqueaste.", "MEMBER PANEL: Your energy, your communities and what you unlocked.");
    case "membership":
      return tL(lang, "PAGO: Lo que compras se activa cuando el pago se confirma.", "PAYMENT: What you buy turns on once the payment is confirmed.");
    case "purchases":
      return tL(lang, "MIS COMPRAS: Lo que compraste y en qué estado está.", "MY PURCHASES: What you bought and where it stands.");
    case "payment-success":
      return tL(lang, "PAGO: Revisando tu pago para activar lo que compraste.", "PAYMENT: Checking your payment to turn on what you bought.");
    case "payment-cancel":
      return tL(lang, "PAGO CANCELADO: Puedes intentarlo de nuevo cuando quieras.", "PAYMENT CANCELED: You can try again whenever you want.");
    case "crm":
      return tL(lang, "CRM: Tus contactos por etapa. Llegan solos desde miembros, compras y el chat.", "CRM: Your contacts by stage. They arrive on their own from members, purchases and the chat.");
    case "inbox":
      return tL(lang, "MENSAJES: Tus conversaciones.", "MESSAGES: Your conversations.");
    case "creator":
      if (second === "dashboard") return tL(lang, "PANEL DEL CREADOR: Tus ventas y tu balance.", "CREATOR PANEL: Your sales and your balance.");
      if (second === "products") return tL(lang, "PRODUCTOS: Ponle precio a tus archivos y carpetas.", "PRODUCTS: Put a price on your files and folders.");
      if (second === "communities" || second === "new-community") return tL(lang, "NUEVA COMUNIDAD: Crear la tuya es gratis.", "NEW COMMUNITY: Creating yours is free.");
      break;
    case "my-projects":
      return tL(lang, "MIS PROYECTOS: Tus comunidades y sus dominios.", "MY PROJECTS: Your communities and their domains.");
    case "white-label":
      return tL(lang, "MARCA BLANCA: Tu propio Umbral con tu nombre, tu logo y tu dominio.", "WHITE LABEL: Your own Umbral with your name, your logo and your domain.");
    case "pricing":
      return tL(lang, "PRECIOS: Crear tu comunidad es gratis.", "PRICING: Creating your community is free.");
    case "faq":
      return tL(lang, "PREGUNTAS FRECUENTES: Lo que más nos preguntan, con respuestas cortas.", "FAQ: What people ask us most, with short answers.");
    case "seccionX":
      return tL(lang, "SECCIÓN X: Cómo se compara {b} con otras plataformas.", "SECTION X: How {b} compares with other platforms.").replace("{b}", brand);
    case "support":
      return tL(lang, "SOPORTE: Cuéntanos qué pasó y te respondemos.", "SUPPORT: Tell us what happened and we'll get back to you.");
    case "login":
      return tL(lang, "ACCESO: Entra a tu cuenta de {b}.", "SIGN IN: Get into your {b} account.").replace("{b}", brand);
    case "register":
    case "signup":
      return tL(lang, "REGISTRO: Crea tu cuenta gratis.", "SIGN UP: Create your free account.");
    case "verify-mfa":
      return tL(lang, "SEGUNDO PASO: Confirma que eres tú.", "SECOND STEP: Confirm it's you.");
    case "admin":
    case "admin-bunker":
      return tL(lang, "ADMIN: Panel de administración.", "ADMIN: Administration panel.");
    case "privacy":
      return tL(lang, "PRIVACIDAD: Cómo tratamos tus datos.", "PRIVACY: How we handle your data.");
    case "terms":
      return tL(lang, "TÉRMINOS: Las reglas para usar {b}.", "TERMS: The rules for using {b}.").replace("{b}", brand);
  }
  return tL(lang, "{b}: Te digo qué hay en cada página y qué hacen sus botones principales.", "{b}: I tell you what's on each page and what its main buttons do.").replace("{b}", brand);
}

function tabBriefing(id: string, lang: string): string | null {
  switch (id) {
    case "feed":
      return tL(lang, "PUBLICACIONES: Lo último que compartió la comunidad.", "POSTS: The latest the community shared.");
    case "comms":
      return tL(lang, "SALA EN VIVO: La sala de video de la comunidad.", "LIVE ROOM: The community's video room.");
    case "arsenal":
      return tL(lang, "ARSENAL: Herramientas para avanzar más rápido: IA, enfoque y números.", "ARSENAL: Tools to move faster: AI, focus and numbers.");
    case "misiones":
      return tL(lang, "MISIONES: Tus misiones de hoy y la energía que dan.", "MISSIONS: Today's missions and the energy they give.");
    case "eventos":
      return tL(lang, "CLASES: Las próximas clases en vivo y las repeticiones.", "CLASSES: Upcoming live classes and replays.");
    case "recursos":
      return tL(lang, "RECURSOS: Los materiales de la comunidad.", "RESOURCES: The community's materials.");
    case "miembros":
      return tL(lang, "MIEMBROS: Quién forma parte de esta comunidad.", "MEMBERS: Who's part of this community.");
    case "council":
      return tL(lang, "CONSEJO: Aquí se proponen y se votan las decisiones de la comunidad. Se abre con 5.000⚡.", "COUNCIL: Community decisions are proposed and voted on here. Opens at 5,000⚡.");
  }
  return null;
}

/** Qué decir cuando se toca algo (null = no es un botón conocido). */
function actionBriefing(target: HTMLElement, lang: string, brand: string): string | null {
  const tab = target.closest<HTMLElement>("[data-codex-tab]")?.dataset.codexTab;
  if (tab) return tabBriefing(tab, lang);
  const btn = target.closest<HTMLElement>("button, a, [role='button']");
  if (!btn) return null;
  const text = clean(btn.getAttribute("aria-label") || btn.textContent || "");
  if (!text) return null;
  const is = (es: string, en: string) => text === clean(tL(lang, es, en));
  if (is("Pagar con PayPal", "Pay with PayPal")) {
    return tL(lang, "PAYPAL: Pagas en PayPal. {b} no ve los datos de tu tarjeta.", "PAYPAL: You pay on PayPal. {b} never sees your card details.").replace("{b}", brand);
  }
  if (is("Pagar con cripto", "Pay with crypto")) {
    return tL(lang, "CRIPTO: Creando tu cobro. Se confirma solo cuando llega el pago.", "CRYPTO: Creating your payment. It's confirmed only once the money arrives.");
  }
  if (text.includes(clean(tL(lang, "con Tarjeta", "with Card")))) {
    return tL(lang, "TARJETA: Pagas en la ventana de Paddle. {b} no guarda tu tarjeta.", "CARD: You pay in Paddle's window. {b} doesn't store your card.").replace("{b}", brand);
  }
  if (is("USAR ENERGÍA", "USE ENERGY")) return tL(lang, "ENERGÍA: Usando tu energía (⚡) para desbloquear esto.", "ENERGY: Using your energy (⚡) to unlock this.");
  if (is("Empezar enfoque", "Start focus")) return tL(lang, "MODO ENFOQUE: +1⚡ por minuto, hasta 120 al día.", "FOCUS MODE: +1⚡ per minute, up to 120 a day.");
  if (is("Descargar", "Download")) return tL(lang, "DESCARGA: Bajando el archivo a tu equipo.", "DOWNLOAD: Saving the file to your device.");
  if (is("SALIR", "EXIT") || is("Cerrar sesión", "Sign out")) return tL(lang, "SESIÓN: Cerrando tu sesión en este equipo.", "SESSION: Signing you out on this device.");
  return null;
}

export default function UmbralCodex() {
  const pathname = usePathname() || "/";
  const { isAdmin } = useAuth();
  const { lang } = useLang();
  const tenant = useTenant();
  const brand = (tenant && tenant.id !== MASTER_TENANT_ID && tenant.name) || "Umbral";
  const reduceMotion = useReducedMotion();

  const [isMinimized, setIsMinimized] = useState(false);
  const [action, setAction] = useState<string | null>(null);
  const [isCommunity, setIsCommunity] = useState(false);
  const actionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const minimizeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cada página: se abre con lo que hay ahí y se minimiza sola.
  useEffect(() => {
    setIsMinimized(false);
    setAction(null);
    setIsCommunity(false);
    const checks = COMMUNITY_CHECKS_MS.map((ms) =>
      setTimeout(() => {
        if (document.querySelector("[data-codex-tab]")) setIsCommunity(true);
      }, ms),
    );
    minimizeTimer.current = setTimeout(() => setIsMinimized(true), MINIMIZE_MS);
    return () => {
      checks.forEach(clearTimeout);
      if (minimizeTimer.current) clearTimeout(minimizeTimer.current);
    };
  }, [pathname]);

  // Lo que se toca en cualquier parte de la página.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest("[data-codex]")) return;
      const say = actionBriefing(target, lang, brand);
      if (!say) return;
      setAction(say);
      setIsMinimized(false);
      // Lo que se acaba de tocar manda: se ve sus 6 segundos completos y luego se minimiza.
      if (minimizeTimer.current) clearTimeout(minimizeTimer.current);
      if (actionTimer.current) clearTimeout(actionTimer.current);
      actionTimer.current = setTimeout(() => {
        setAction(null);
        setIsMinimized(true);
      }, ACTION_MS);
    };
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("click", onClick);
      if (actionTimer.current) clearTimeout(actionTimer.current);
    };
  }, [lang, brand]);

  const base = pageBriefing(pathname, lang, brand, isCommunity);
  const briefing = action
    ? `>>> ${tL(lang, "ACCIÓN DETECTADA", "ACTION DETECTED")}: ${action}`
    : isAdmin
      ? `>>> ${tL(lang, "ARQUITECTO", "ARCHITECT")} // ${base}`
      : base;

  return (
    <motion.button
      type="button"
      data-codex
      onClick={() => setIsMinimized((m) => !m)}
      aria-expanded={!isMinimized}
      aria-label={isMinimized ? tL(lang, "Abrir Codex", "Open Codex") : undefined}
      initial={reduceMotion ? false : { opacity: 0, x: -50 }}
      animate={{
        opacity: 1,
        x: 0,
        width: isMinimized ? "45px" : "340px",
        height: isMinimized ? "45px" : "auto",
      }}
      transition={reduceMotion ? { duration: 0 } : undefined}
      style={{ maxWidth: "calc(100vw - 32px)" }}
      className="fixed bottom-[88px] left-4 md:bottom-10 md:left-10 z-40 cursor-pointer pointer-events-auto text-left rounded-r-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
    >
      <span
        className={`relative block bg-black/95 backdrop-blur-2xl border-l-4 ${isMinimized ? "border-emerald-500/20" : "border-emerald-500"} p-4 rounded-r-2xl border border-white/5 overflow-hidden transition-all duration-500 shadow-2xl`}
      >
        {action && !isMinimized && !reduceMotion && (
          <motion.span
            aria-hidden
            initial={{ top: "-10%" }}
            animate={{ top: "110%" }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
            className="absolute left-0 w-full h-[2px] bg-emerald-400 shadow-[0_0_15px_#10b981] z-10 opacity-60"
          />
        )}
        <span className="flex items-center gap-3">
          <span
            aria-hidden
            className={`w-2 h-2 shrink-0 rounded-full shadow-[0_0_15px_#10b981] ${isMinimized ? "bg-emerald-500/30" : "bg-emerald-500 motion-safe:animate-pulse"}`}
          />
          {!isMinimized && (
            <span className="text-[9px] text-emerald-500 font-black uppercase tracking-[0.4em] italic">
              Codex_v4.6_Omni
            </span>
          )}
        </span>
        {!isMinimized && (
          <motion.span
            key={briefing}
            initial={reduceMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="block text-[10px] text-gray-100 font-mono mt-3 leading-relaxed uppercase italic tracking-wider"
          >
            {briefing}
          </motion.span>
        )}
      </span>
    </motion.button>
  );
}
