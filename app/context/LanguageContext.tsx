"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { translations } from "@/lib/languages";
import { isLang, LANG_COOKIE, LANG_COOKIE_MAX_AGE, type Lang } from "@/lib/lang";

export const LANGS: { code: Lang; label: string; flag: string }[] = [
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "pt", label: "Português", flag: "🇧🇷" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "ru", label: "Русский", flag: "🇷🇺" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
];

const LanguageContext = createContext<{
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: any;
}>({
  lang: "es",
  setLang: () => {},
  t: translations.es,
});

/** Guarda la elección en una cookie para que el servidor dibuje las próximas páginas en ese idioma. */
function rememberLang(lang: Lang) {
  try {
    document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${LANG_COOKIE_MAX_AGE}; samesite=lax`;
  } catch {
    /* sin cookies: igual funciona en esta visita */
  }
}

/**
 * El idioma llega decidido desde el servidor (URL ?lang=, cookie, país o navegador), así la
 * página se dibuja completa desde el primer momento: la ve la persona sin esperar y la leen los
 * buscadores y las IA, que no ejecutan JavaScript.
 * Si la persona eligió antes un idioma (guardado solo en este navegador), se aplica al cargar y
 * se pasa a la cookie para las próximas visitas.
 */
export function LanguageProvider({
  children,
  initialLang = "es",
  fromUrl = false,
}: {
  children: React.ReactNode;
  initialLang?: Lang;
  fromUrl?: boolean;
}) {
  const [lang, setLang] = useState<Lang>(initialLang);

  useEffect(() => {
    if (fromUrl) return; // la URL pidió un idioma: se respeta en esta visita
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(LANG_COOKIE);
    } catch {
      saved = null;
    }
    if (isLang(saved)) {
      rememberLang(saved);
      if (saved !== initialLang) setLang(saved);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // <html lang> sigue al idioma que se ve (lectores de pantalla, traductores, buscadores)
  useEffect(() => {
    try {
      document.documentElement.lang = lang;
    } catch {
      /* nada */
    }
  }, [lang]);

  const handleSetLang = (newLang: Lang) => {
    setLang(newLang);
    try {
      localStorage.setItem(LANG_COOKIE, newLang);
    } catch {
      /* nada */
    }
    rememberLang(newLang);
  };

  // Fallback POR-CLAVE: si un idioma no tiene una frase, cae a inglés y luego a español
  // (así nunca queda en blanco mientras se completa el diccionario).
  const base = translations[lang] || {};
  const currentT = new Proxy(base, {
    get(target: any, prop: string) {
      return target[prop] ?? translations.en?.[prop] ?? translations.es?.[prop];
    },
  });

  return (
    <LanguageContext.Provider
      value={{ lang, setLang: handleSetLang, t: currentT }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const context = useContext(LanguageContext);
  if (!context)
    throw new Error("useLang debe usarse dentro de LanguageProvider");
  return context;
}
