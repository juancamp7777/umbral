/**
 * 🌍 Idiomas de la sala en vivo (subtítulos, voz traducida y chat).
 * `speech` = código para el reconocimiento de voz del navegador; `voice` = prefijos de voces preferidas.
 */
export type LiveLang = {
  code: string;
  name: string; // nombre en su propio idioma
  flag: string;
  speech: string;
  voice: string[];
};

export const LIVE_LANGS: LiveLang[] = [
  { code: "es", name: "Español", flag: "🇪🇸", speech: "es-MX", voice: ["es-MX", "es-US", "es-419", "es-CO", "es-ES"] },
  { code: "en", name: "English", flag: "🇺🇸", speech: "en-US", voice: ["en-US", "en-GB", "en-AU"] },
  { code: "pt", name: "Português", flag: "🇧🇷", speech: "pt-BR", voice: ["pt-BR", "pt-PT"] },
  { code: "fr", name: "Français", flag: "🇫🇷", speech: "fr-FR", voice: ["fr-FR", "fr-CA"] },
  { code: "de", name: "Deutsch", flag: "🇩🇪", speech: "de-DE", voice: ["de-DE", "de-AT"] },
  { code: "it", name: "Italiano", flag: "🇮🇹", speech: "it-IT", voice: ["it-IT"] },
  { code: "ru", name: "Русский", flag: "🇷🇺", speech: "ru-RU", voice: ["ru-RU"] },
  { code: "uk", name: "Українська", flag: "🇺🇦", speech: "uk-UA", voice: ["uk-UA"] },
  { code: "zh", name: "中文", flag: "🇨🇳", speech: "zh-CN", voice: ["zh-CN", "cmn-Hans-CN", "zh-TW"] },
  { code: "ja", name: "日本語", flag: "🇯🇵", speech: "ja-JP", voice: ["ja-JP"] },
  { code: "ko", name: "한국어", flag: "🇰🇷", speech: "ko-KR", voice: ["ko-KR"] },
  { code: "ar", name: "العربية", flag: "🇸🇦", speech: "ar-SA", voice: ["ar-SA", "ar-EG", "ar"] },
  { code: "hi", name: "हिन्दी", flag: "🇮🇳", speech: "hi-IN", voice: ["hi-IN"] },
];

const BY_CODE = new Map(LIVE_LANGS.map((l) => [l.code, l]));

export function liveLang(code: string | undefined | null): LiveLang {
  return BY_CODE.get(String(code || "").slice(0, 2).toLowerCase()) || LIVE_LANGS[0];
}

export function isLiveLang(code: unknown): code is string {
  return typeof code === "string" && BY_CODE.has(code);
}

/** Código de reconocimiento de voz: si el navegador está en una variante del mismo idioma (es-CO), se usa esa. */
export function speechCode(code: string): string {
  const l = liveLang(code);
  if (typeof navigator !== "undefined") {
    const nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]).filter(Boolean);
    const match = nav.find((n) => n.toLowerCase().startsWith(l.code + "-"));
    if (match) return match;
  }
  return l.speech;
}

/** Idioma de la interfaz de Umbral → idioma de la sala (si no está, español). */
export function defaultLiveLang(uiLang: string | undefined): string {
  return isLiveLang(uiLang) ? (uiLang as string) : "es";
}
