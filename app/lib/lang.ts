/**
 * 🌐 Idiomas de Umbral y cómo se elige el de cada visita.
 * Lo usan el servidor (para dibujar la página ya en el idioma correcto, que es lo que leen los
 * buscadores y las IA) y el navegador (para recordar la elección de la persona).
 *
 * Orden: ?lang= en la URL → cookie umbral_lang (elección de la persona) → país de la conexión →
 * idioma del navegador → inglés.
 */

export const LANG_CODES = ["es", "en", "pt", "de", "ru", "fr"] as const;
export type Lang = (typeof LANG_CODES)[number];

/** Cookie (y clave de localStorage) con el idioma que eligió la persona. */
export const LANG_COOKIE = "umbral_lang";
/** Un año. */
export const LANG_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Cabeceras internas que pone el proxy para el servidor (nunca se confía en las del navegador). */
export const LANG_HEADER = "x-umbral-lang";
export const PATH_HEADER = "x-umbral-path";

/** País → idioma de la plataforma. Los países que no están aquí ven inglés. */
export const COUNTRY_LANG: Record<string, Lang> = {
  // Español
  ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es", VE: "es", EC: "es",
  GT: "es", CU: "es", BO: "es", DO: "es", HN: "es", PY: "es", SV: "es", NI: "es",
  CR: "es", PA: "es", UY: "es", GQ: "es", PR: "es",
  // Português
  BR: "pt", PT: "pt", AO: "pt", MZ: "pt", CV: "pt",
  // Deutsch
  DE: "de", AT: "de", CH: "de", LI: "de",
  // Русский
  RU: "ru", BY: "ru", KZ: "ru", KG: "ru",
  // Français
  FR: "fr", BE: "fr", LU: "fr", MC: "fr", CI: "fr", SN: "fr", CM: "fr", CD: "fr",
};

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANG_CODES as readonly string[]).includes(v);
}

/** Idioma de un país (código ISO de 2 letras). Inglés si no está en la lista. */
export function langFromCountry(country: string | null | undefined): Lang {
  return COUNTRY_LANG[String(country || "").toUpperCase()] || "en";
}

/** Primer idioma de la cabecera Accept-Language que Umbral tiene (o null). */
export function langFromAcceptLanguage(header: string | null | undefined): Lang | null {
  for (const part of String(header || "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLang(code)) return code;
  }
  return null;
}

/**
 * Idioma inicial de una visita, a partir de lo que el servidor sabe de ella.
 * `fromUrl` dice si lo pidió la URL (?lang=): en ese caso no se cambia por la elección guardada.
 */
export function pickLang(input: {
  urlLang?: string | null;
  cookieLang?: string | null;
  country?: string | null;
  acceptLanguage?: string | null;
}): { lang: Lang; fromUrl: boolean } {
  if (isLang(input.urlLang)) return { lang: input.urlLang, fromUrl: true };
  if (isLang(input.cookieLang)) return { lang: input.cookieLang, fromUrl: false };
  if (input.country) return { lang: langFromCountry(input.country), fromUrl: false };
  return { lang: langFromAcceptLanguage(input.acceptLanguage) || "en", fromUrl: false };
}
