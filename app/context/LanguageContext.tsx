"use client";
import { createContext, useContext, useState } from "react";

type Lang = "es" | "en";

const texts = {
  es: {
    activate: "Activar membresía",
    exclusive: "Contenido exclusivo",
  },
  en: {
    activate: "Activate membership",
    exclusive: "Exclusive content",
  },
};

const LangContext = createContext<any>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("es");

  return (
    <LangContext.Provider value={{ lang, setLang, t: texts[lang] }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
