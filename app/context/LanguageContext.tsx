"use client";

import { createContext, useContext, useState } from "react";

type Lang = "es" | "en";

const texts = {
  es: {
    explore: "Explorar",
    login: "Entrar",
    register: "Crear cuenta",
    dashboard: "Dashboard",
    logout: "Salir",
    activate: "Activar membresía",
    exclusive: "Contenido exclusivo",
  },
  en: {
    explore: "Explore",
    login: "Login",
    register: "Create account",
    dashboard: "Dashboard",
    logout: "Logout",
    activate: "Activate membership",
    exclusive: "Exclusive content",
  },
};

type LangContextType = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (typeof texts)["es"];
};

const LangContext = createContext<LangContextType | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("es");

  return (
    <LangContext.Provider value={{ lang, setLang, t: texts[lang] }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
  return ctx;
}
