"use client";

import { createContext, useContext, useState } from "react";

type Lang = "es" | "en";

const texts = {
  es: {
   heroTitle: "Comunidades donde el conocimiento sí importa",
heroSubtitle:
  "Aprende, crea y crece con personas reales. Sin humo. Sin promesas falsas.", 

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
    loadingPosts: "Cargando conversaciones…",

    viewComments: "Ver conversación",
    hideComments: "Ocultar conversación",
    loadingComments: "Cargando respuestas…",
    commentPlaceholder: "Aporta algo que ayude a avanzar la conversación…",
    reply: "Responder",
    thanks: "Gracias por aportar a la conversación",
  },

  en: {
   heroTitle: "Communities where knowledge truly matters",
heroSubtitle:
  "Learn, build, and grow with real people. No hype. No empty promises.", 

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
    loadingPosts: "Loading conversations…",

    viewComments: "View conversation",
    hideComments: "Hide conversation",
    loadingComments: "Loading replies…",
    commentPlaceholder: "Add something that moves the conversation forward…",
    reply: "Reply",
    thanks: "Thanks for contributing to the conversation",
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

