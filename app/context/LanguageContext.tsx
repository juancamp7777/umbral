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

    lockedTitle: "Contenido exclusivo",
    lockedDescription:
      "Esta comunidad es parte del ecosistema premium de Umbral.",

    noPosts: "Aún no hay conversaciones. Sé la primera voz.",

    viewComments: "Ver conversación",
    hideComments: "Ocultar conversación",
    loadingComments: "Cargando respuestas…",
    thanks: "Gracias por aportar a la conversación",
    commentPlaceholder: "Aporta algo que ayude a avanzar la conversación…",
    reply: "Responder",
  },

  en: {
    explore: "Explore",
    login: "Login",
    register: "Create account",
    dashboard: "Dashboard",
    logout: "Logout",

    activate: "Activate membership",
    exclusive: "Exclusive content",

    lockedTitle: "Members-only content",
    lockedDescription:
      "This community is part of Umbral’s premium ecosystem.",

    noPosts: "No conversations yet. Be the first voice.",

    viewComments: "View conversation",
    hideComments: "Hide conversation",
    loadingComments: "Loading replies…",
    thanks: "Thanks for contributing to the conversation",
    commentPlaceholder: "Add something that moves the conversation forward…",
    reply: "Reply",
  },
};

type LangContextType = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: typeof texts.es;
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
  if (!ctx) throw new Error("useLang must be used within LanguageProvider");
  return ctx;
}
