"use client";

import { createContext, useContext, useState } from "react";

type Lang = "es" | "en";

const texts = {
  es: {
    // Header
    explore: "Explorar",
    login: "Entrar",
    register: "Crear cuenta",
    dashboard: "Dashboard",
    logout: "Salir",

    // Landing
    heroTitle: "Comunidades donde el conocimiento sí importa",
    heroSubtitle:
      "Aprende, crea y crece con personas reales. Sin humo. Sin promesas falsas.",
    exploreCta: "Explorar",

    // Explore
    designTitle: "Diseño con propósito",
    designDesc:
      "Diseñar no para vender más, sino para impactar mejor. Comunidad para diseñadores conscientes.",

exploreTitle: "Explora comunidades con propósito",
exploreSubtitle:
  "Diseño, programación y negocios sin humo. Personas reales, conversaciones reales.",

    devTitle: "Programación desde cero",
    devDesc:
      "Aprende a programar sin tecnicismos, paso a paso y con personas reales.",

    businessTitle: "Emprender sin humo",
    businessDesc:
      "Negocios reales, sin promesas falsas ni gurús vacíos.",

    // Membership
    membershipTitle: "Contenido exclusivo",
    membershipDesc:
      "Accede a comunidades privadas, conversaciones profundas y aprendizaje real.",
    activate: "Activar membresía",

    // Community locked
    lockedTitle: "Contenido exclusivo",
    lockedDescription:
      "Esta comunidad es parte del ecosistema premium de Umbral.",

    // Feed
    noPosts: "Aún no hay conversaciones. Sé la primera voz.",
    loadingPosts: "Cargando conversaciones…",

    // Comments
    viewComments: "Ver conversación",
    hideComments: "Ocultar conversación",
    loadingComments: "Cargando respuestas…",
    commentPlaceholder:
      "Aporta algo que ayude a avanzar la conversación…",
    reply: "Responder",
    thanks: "Gracias por aportar a la conversación",
  },

  en: {
    explore: "Explore",
    login: "Login",
    register: "Create account",
    dashboard: "Dashboard",
    logout: "Logout",

    heroTitle: "Communities where knowledge truly matters",
    heroSubtitle:
      "Learn, create and grow with real people. No hype. No fake promises.",
    exploreCta: "Explore",

    designTitle: "Design with purpose",
    designDesc:
      "Design not to sell more, but to create real impact.",

exploreTitle: "Explore purpose-driven communities",
exploreSubtitle:
  "Design, development and business without hype. Real people, real conversations.",

    devTitle: "Programming from scratch",
    devDesc:
      "Learn to code step by step, without jargon, with real people.",

    businessTitle: "Build without hype",
    businessDesc:
      "Real businesses, no fake promises, no empty gurus.",

    membershipTitle: "Exclusive content",
    membershipDesc:
      "Access private communities, deep conversations and real learning.",
    activate: "Activate membership",

    lockedTitle: "Exclusive content",
    lockedDescription:
      "This community is part of the Umbral premium ecosystem.",

    noPosts: "No conversations yet. Be the first voice.",
    loadingPosts: "Loading conversations…",

    viewComments: "View conversation",
    hideComments: "Hide conversation",
    loadingComments: "Loading replies…",
    commentPlaceholder:
      "Add something that moves the conversation forward…",
    reply: "Reply",
    thanks: "Thanks for contributing",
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

