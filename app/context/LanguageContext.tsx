"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { translations } from "@/lib/languages";

type Lang = "es" | "en" | "pt" | "de" | "ru" | "fr";
export const LANGS: { code: Lang; label: string; flag: string }[] = [
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "pt", label: "Português", flag: "🇧🇷" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "ru", label: "Русский", flag: "🇷🇺" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
];
const LANG_CODES: Lang[] = ["es", "en", "pt", "de", "ru", "fr"];

const LanguageContext = createContext<{
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: any;
}>({
  lang: "es",
  setLang: () => {},
  t: translations.es,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("es");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // 1) Si el usuario ya eligió idioma manualmente, respetarlo siempre.
    const savedLang = localStorage.getItem("umbral_lang") as Lang;
    if (savedLang && LANG_CODES.includes(savedLang)) {
      setLang(savedLang);
      setMounted(true);
      return;
    }
    // 2) Primera visita sin preferencia: auto-detectar idioma por IP (país).
    //    No se persiste: una elección manual posterior tiene prioridad.
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        setMounted(true);
      }
    };
    fetch("/api/geo")
      .then((r) => r.json())
      .then((d) => {
        if (d && LANG_CODES.includes(d.lang)) setLang(d.lang as Lang);
      })
      .catch(() => {})
      .finally(finish);
    // Red de seguridad: si el geo tarda, revelar igual a los 700ms.
    const t = setTimeout(finish, 700);
    return () => clearTimeout(t);
  }, []);

  const handleSetLang = (newLang: Lang) => {
    setLang(newLang);
    localStorage.setItem("umbral_lang", newLang);
  };

  // Si no ha montado, devolvemos el idioma por defecto para evitar errores de hidratación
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
      {mounted ? children : <div className="bg-transparent min-h-screen" />}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const context = useContext(LanguageContext);
  if (!context)
    throw new Error("useLang debe usarse dentro de LanguageProvider");
  return context;
}
