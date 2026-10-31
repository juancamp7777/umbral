// 🌐 Idioma de la visita actual, decidido en el servidor (SERVER-ONLY: usa next/headers).
// Mismo criterio que lib/lang.ts: ?lang= → cookie → país → navegador → inglés.

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { LANG_COOKIE, LANG_HEADER, PATH_HEADER, pickLang, type Lang } from "./lang";

export const visitLang = cache(async (): Promise<{ lang: Lang; fromUrl: boolean }> => {
  const h = await headers();
  const c = await cookies();
  return pickLang({
    urlLang: h.get(LANG_HEADER),
    cookieLang: c.get(LANG_COOKIE)?.value,
    country: h.get("x-vercel-ip-country"),
    acceptLanguage: h.get("accept-language"),
  });
});

/** Ruta de la visita (la pone el proxy), sin el ?lang=. */
export async function visitPath(): Promise<string> {
  const h = await headers();
  const p = h.get(PATH_HEADER) || "/";
  return p.startsWith("/") ? p : "/";
}
