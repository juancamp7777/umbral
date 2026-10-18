"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { translations } from "@/lib/languages";

type Lang = "es" | "en";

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
    // Usamos "umbral_lang" para ser consistentes con todo el proyecto
    const savedLang = localStorage.getItem("umbral_lang") as Lang;
    if (savedLang && (savedLang === "es" || savedLang === "en")) {
      setLang(savedLang);
    }
    setMounted(true);
  }, []);

  const handleSetLang = (newLang: Lang) => {
    setLang(newLang);
    localStorage.setItem("umbral_lang", newLang);
  };

  // Si no ha montado, devolvemos el idioma por defecto para evitar errores de hidratación
  const currentT = translations[lang] || translations.es;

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
