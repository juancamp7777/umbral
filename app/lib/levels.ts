import { tL } from "@/lib/languages";

/**
 * 🏆 Niveles de Umbral. Salen de la XP: toda la energía que una persona GANÓ con acciones reales
 * (likes recibidos, publicar, clases en vivo, ventas, invitaciones, enfoque). Gastar energía no
 * baja la XP, así que el nivel nunca retrocede.
 */
export type LevelInfo = {
  level: number;
  name: string;
  min: number;
  /** XP del siguiente nivel (null si ya es el último). */
  next: number | null;
  /** 0..1 de avance hacia el siguiente nivel. */
  progress: number;
};

const LEVELS: { min: number; es: string; en: string }[] = [
  { min: 0, es: "Iniciado", en: "Initiate" },
  { min: 100, es: "Guardián", en: "Guardian" },
  { min: 500, es: "Maestro", en: "Master" },
  { min: 1000, es: "Soberano", en: "Sovereign" },
  { min: 2000, es: "Arquitecto", en: "Architect" },
  { min: 5000, es: "Leviatán", en: "Leviathan" },
  { min: 10000, es: "Oráculo", en: "Oracle" },
  { min: 20000, es: "Singularidad", en: "Singularity" },
];

/** A partir de qué nivel se entra al Consejo de una comunidad. */
export const COUNCIL_LEVEL = 6;

export function levelFor(xp: number, lang: string): LevelInfo {
  const value = Math.max(0, Math.floor(Number(xp) || 0));
  let i = 0;
  for (let k = LEVELS.length - 1; k >= 0; k--) {
    if (value >= LEVELS[k].min) {
      i = k;
      break;
    }
  }
  const cur = LEVELS[i];
  const nxt = LEVELS[i + 1] || null;
  const progress = nxt ? Math.min(1, (value - cur.min) / (nxt.min - cur.min)) : 1;
  return { level: i + 1, name: tL(lang, cur.es, cur.en), min: cur.min, next: nxt ? nxt.min : null, progress };
}

/** Experiencia con la que empieza un nivel (1 = primer nivel). */
export function minXpForLevel(level: number): number {
  return LEVELS[Math.max(0, Math.min(LEVELS.length, Math.floor(level)) - 1)]?.min ?? 0;
}

export function formatEnergy(n: number, lang: string): string {
  try {
    return new Intl.NumberFormat(lang === "es" ? "es-CO" : lang || "en").format(Math.round(Number(n) || 0));
  } catch {
    return String(Math.round(Number(n) || 0));
  }
}
