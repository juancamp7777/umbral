import { NextResponse } from "next/server";

// Mapa país -> idioma de la plataforma (es/en/pt/de/ru/fr). Default: en.
const COUNTRY_LANG: Record<string, string> = {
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

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  // Vercel inyecta el país en este header en producción.
  const country = (req.headers.get("x-vercel-ip-country") || "").toUpperCase();
  const lang = COUNTRY_LANG[country] || "en";
  return NextResponse.json({ country, lang });
}
