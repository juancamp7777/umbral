
"use client";

import { createContext, useContext, useState } from "react";

export type Lang = "es" | "en";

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

  viewComments: string;
  hideComments: string;
  loadingComments: string;
  thanks: string;
  commentPlaceholder: string;
  reply: string;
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

    viewComments: "Ver conversación",
    hideComments: "Ocultar conversación",
    loadingComments: "Cargando respuestas…",
    thanks: "Gracias por aportar a la conversación",
    commentPlaceholder:
      "Aporta algo que ayude a avanzar la conversación…",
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

    lockedTitle: "Exclusive content",
    lockedDescription:
      "This community is part of the Umbral premium ecosystem.",

    noPosts: "No conversations yet. Be the first voice.",

    viewComments: "View conversation",
    hideComments: "Hide conversation",
    loadingComments: "Loading replies…",
    thanks: "Thanks for contributing to the discussion",
    commentPlaceholder:
      "Add something that moves the conversation forward…",
    reply: "Reply",
  },
};

const LanguageContext = createContext<{
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Translations;
} | null>(null);

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLang] = useState<Lang>("es");

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: texts[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
  return ctx;
}
