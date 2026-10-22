/**
 * 🎯 MarketPredator — utilidades del radar (fase 1).
 * Normaliza URLs (sin repetidos), reconoce cuándo una URL es una conversación real (post o
 * comentario, no un artículo), nombra la plataforma y ubica países en el mapa sin inventar coordenadas.
 */

// Idiomas en los que el radar puede buscar (mundial, no solo Latinoamérica).
export const RADAR_LANGUAGES: { code: string; es: string; en: string }[] = [
  { code: "es", es: "Español", en: "Spanish" },
  { code: "en", es: "Inglés", en: "English" },
  { code: "pt", es: "Portugués", en: "Portuguese" },
  { code: "fr", es: "Francés", en: "French" },
  { code: "de", es: "Alemán", en: "German" },
  { code: "it", es: "Italiano", en: "Italian" },
  { code: "ru", es: "Ruso", en: "Russian" },
  { code: "sv", es: "Sueco", en: "Swedish" },
  { code: "nl", es: "Neerlandés", en: "Dutch" },
  { code: "pl", es: "Polaco", en: "Polish" },
  { code: "tr", es: "Turco", en: "Turkish" },
  { code: "ja", es: "Japonés", en: "Japanese" },
];
export const RADAR_LANGUAGE_CODES = RADAR_LANGUAGES.map((l) => l.code);

// Fuentes por defecto: conversaciones abiertas, sin depender de Google ni de Meta.
export const DEFAULT_RADAR_PLATFORMS = [
  "reddit.com",
  "x.com",
  "linkedin.com",
  "bsky.app",
  "news.ycombinator.com",
  "indiehackers.com",
  "quora.com",
  "mastodon.social",
];

export function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    let host = u.hostname.toLowerCase().replace(/^(www|m|mobile|old|new|np)\./, "");
    if (host === "twitter.com") host = "x.com";
    let path = u.pathname.replace(/\/+$/, "") || "/";
    // Reddit: el slug del título no importa, el id del hilo sí
    const rd = host.endsWith("reddit.com") ? path.match(/^(\/r\/[^/]+\/comments\/[a-z0-9]+)/i) : null;
    if (rd) path = rd[1].toLowerCase();
    // Hacker News usa ?id= como identidad del item
    const keep = host === "news.ycombinator.com" && u.searchParams.get("id") ? `?id=${u.searchParams.get("id")}` : "";
    return `${host}${path}${keep}`;
  } catch {
    return raw.trim().toLowerCase();
  }
}

/** ¿La URL es una conversación (post, hilo, comentario, pregunta) y no un artículo o una portada? */
export function isConversationUrl(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m|old|new)\./, "");
  const p = u.pathname;
  if (host.endsWith("reddit.com")) return /\/comments\//.test(p);
  if (host === "x.com" || host === "twitter.com") return /\/status\/\d+/.test(p);
  if (host.endsWith("linkedin.com")) return /\/(posts|feed\/update)\//.test(p);
  if (host === "bsky.app") return /\/profile\/[^/]+\/post\//.test(p);
  if (host === "news.ycombinator.com") return p === "/item" && u.searchParams.has("id");
  if (host.endsWith("indiehackers.com")) return /\/post\//.test(p);
  if (host.endsWith("quora.com")) return p.length > 1 && !/^\/(profile|topic|search)\b/.test(p);
  if (host.endsWith("youtube.com")) return p === "/watch";
  if (host.endsWith("tiktok.com")) return /\/video\//.test(p);
  if (host.endsWith("facebook.com")) return /\/(posts|permalink|groups\/[^/]+\/posts)\//.test(p);
  // Mastodon y otros foros: /@usuario/123456 o /t/tema/123 (Discourse)
  if (/\/@[^/]+\/\d+/.test(p) || /\/t\/[^/]+\/\d+/.test(p)) return true;
  if (KNOWN_HOSTS.some((h) => host === h || host.endsWith("." + h))) return false;
  // Sitios que agrega el usuario (foros, comunidades…): se acepta lo que parece un hilo o una
  // publicación (un id numérico o una ruta con varios niveles) y se descartan portadas, etiquetas y
  // búsquedas. La IA después descarta los artículos que se cuelen.
  if (/\/(tag|tags|category|categories|search|buscar|login|signup|about|precios|pricing)(\/|$)/i.test(p)) return false;
  const depth = p.split("/").filter(Boolean).length;
  return /\d{4,}/.test(p + u.search) || depth >= 2;
}

const KNOWN_HOSTS = [
  "reddit.com", "x.com", "twitter.com", "linkedin.com", "bsky.app", "news.ycombinator.com", "indiehackers.com",
  "quora.com", "youtube.com", "tiktok.com", "facebook.com",
];

/** Convierte lo que escribe el usuario ("https://www.foro.com/x", "foro.com") en un dominio limpio, o null. */
export function cleanDomain(input: string): string | null {
  let v = String(input || "").trim().toLowerCase();
  if (!v) return null;
  if (!/^https?:\/\//.test(v)) v = "https://" + v;
  try {
    const host = new URL(v).hostname.replace(/^www\./, "");
    return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(host) && host.length <= 80 ? host : null;
  } catch {
    return null;
  }
}

export function platformOf(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes("reddit.com")) return "Reddit";
  if (s.includes("x.com/") || s.includes("twitter.com")) return "X";
  if (s.includes("linkedin.com")) return "LinkedIn";
  if (s.includes("bsky.app")) return "Bluesky";
  if (s.includes("news.ycombinator.com")) return "Hacker News";
  if (s.includes("indiehackers.com")) return "Indie Hackers";
  if (s.includes("quora.com")) return "Quora";
  if (s.includes("youtube.com")) return "YouTube";
  if (s.includes("tiktok.com")) return "TikTok";
  if (s.includes("facebook.com")) return "Facebook";
  if (/\/@[^/]+\/\d+/.test(s)) return "Mastodon";
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return "Foro";
  }
}

/**
 * País de la publicación según el enlace, cuando la red lo dice: LinkedIn suele publicar perfiles
 * y posts bajo el subdominio del país de su autor (co.linkedin.com = Colombia, uk = Reino Unido).
 * Devuelve el código ISO (solo si está en el mapa) o null. Nunca adivina por el idioma.
 */
export function countryFromUrl(raw: string): string | null {
  try {
    const host = new URL(raw).hostname.toLowerCase();
    const m = host.match(/^([a-z]{2})\.linkedin\.com$/);
    if (!m) return null;
    const cc = m[1] === "uk" ? "GB" : m[1].toUpperCase();
    return COUNTRY_CENTROIDS[cc] ? cc : null;
  } catch {
    return null;
  }
}

// Centro aproximado de cada país (para el mapa). Solo se usa si se sabe el país del autor.
export const COUNTRY_CENTROIDS: Record<string, [number, number, string]> = {
  AR: [-34.0, -64.0, "Argentina"], AU: [-25.3, 133.8, "Australia"], AT: [47.5, 14.6, "Austria"],
  BE: [50.5, 4.5, "Bélgica"], BO: [-16.3, -63.6, "Bolivia"], BR: [-14.2, -51.9, "Brasil"],
  CA: [56.1, -106.3, "Canadá"], CL: [-35.7, -71.5, "Chile"], CN: [35.9, 104.2, "China"],
  CO: [4.6, -74.1, "Colombia"], CR: [9.7, -83.8, "Costa Rica"], CU: [21.5, -77.8, "Cuba"],
  CZ: [49.8, 15.5, "Chequia"], DE: [51.2, 10.5, "Alemania"], DK: [56.3, 9.5, "Dinamarca"],
  DO: [18.7, -70.2, "República Dominicana"], EC: [-1.8, -78.2, "Ecuador"], EG: [26.8, 30.8, "Egipto"],
  ES: [40.5, -3.7, "España"], FI: [61.9, 25.7, "Finlandia"], FR: [46.2, 2.2, "Francia"],
  GB: [55.4, -3.4, "Reino Unido"], GR: [39.1, 21.8, "Grecia"], GT: [15.8, -90.2, "Guatemala"],
  HN: [15.2, -86.2, "Honduras"], HU: [47.2, 19.5, "Hungría"], IE: [53.4, -8.2, "Irlanda"],
  IL: [31.0, 34.9, "Israel"], IN: [20.6, 79.0, "India"], ID: [-0.8, 113.9, "Indonesia"],
  IT: [41.9, 12.6, "Italia"], JP: [36.2, 138.3, "Japón"], KR: [35.9, 127.8, "Corea del Sur"],
  MA: [31.8, -7.1, "Marruecos"], MX: [23.6, -102.6, "México"], NG: [9.1, 8.7, "Nigeria"],
  NI: [12.9, -85.2, "Nicaragua"], NL: [52.1, 5.3, "Países Bajos"], NO: [60.5, 8.5, "Noruega"],
  NZ: [-40.9, 174.9, "Nueva Zelanda"], PA: [8.5, -80.8, "Panamá"], PE: [-9.2, -75.0, "Perú"],
  PH: [12.9, 121.8, "Filipinas"], PL: [51.9, 19.1, "Polonia"], PR: [18.2, -66.6, "Puerto Rico"],
  PT: [39.4, -8.2, "Portugal"], PY: [-23.4, -58.4, "Paraguay"], RO: [45.9, 25.0, "Rumania"],
  RU: [61.5, 105.3, "Rusia"], SA: [23.9, 45.1, "Arabia Saudita"], SE: [60.1, 18.6, "Suecia"],
  CH: [46.8, 8.2, "Suiza"], SV: [13.8, -88.9, "El Salvador"], TR: [39.0, 35.2, "Turquía"],
  UA: [48.4, 31.2, "Ucrania"], US: [37.1, -95.7, "Estados Unidos"], UY: [-32.5, -55.8, "Uruguay"],
  VE: [6.4, -66.6, "Venezuela"], ZA: [-30.6, 22.9, "Sudáfrica"], AE: [23.4, 53.8, "Emiratos Árabes"],
};
