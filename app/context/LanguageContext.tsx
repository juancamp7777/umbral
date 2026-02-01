"use client";

import { createContext, useContext, useState } from "react";

type Lang = "es" | "en";

type Translations = {
  explore: string;
  login: string;
  register: string;
  dashboard: string;
  logout: string;
  activate: string;
  exclusive: string;

  lockedTitle: string;
  lockedDescription: string;

  noPosts: string;
  loadingComments: string;
  viewComments: string;
  hideComments: string;
  commentPlaceholder: string;
  reply: string;
  thanks: string;
};

const texts: Record<Lang, Translations> = {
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
    loadingComments: "Cargando respuestas…",
    viewComments: "Ver conversación",
    hideComments: "Ocultar conversación",
    commentPlaceholder: "Aporta algo que ayude a avanzar la conversación…",
    reply: "Responder",
    thanks: "Gracias por aportar a la conversación",
  },

  en: {
    explore: "Explore",
    login: "Login",
    register: "Create account",
    dashboard: "Dashboard",
    logout: "Logout",
    activate: "Activate membership",
    exclusive: "Exclusive content",

    lockedTitle: "Exclusive content",
    lockedDescription:
      "This community is part of Umbral’s premium ecosystem.",

    noPosts: "There are no conversations yet. Be the first voice.",
    loadingComments: "Loading replies…",
    viewComments: "View conversation",
    hideComments: "Hide conversation",
    commentPlaceholder: "Add something that moves the conversation forward…",
    reply: "Reply",
    thanks: "Thanks for contributing to the conversation",
  },
};

const LangContext = createContext<{
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Translations;
} | null>(null);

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

