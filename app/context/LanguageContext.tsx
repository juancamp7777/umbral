"use client";

import { createContext, useContext, useState } from "react";

type Translations = {
  // NAV
  explore: string;
  login: string;
  register: string;
  dashboard: string;
  logout: string;

  welcomeMember: string;
  welcomeCreator: string;

  // AUTH
  loginTitle: string;
  loginSubtitle: string;
  email: string;
  password: string;
  loginButton: string;
  loginError: string;
  registerButton: string;

  // MEMBERSHIP
  membershipTitle: string;
  membershipIntro: string;
  membershipPlan: string;
  benefit1: string;
  benefit2: string;
  benefit3: string;
  benefit4: string;
  benefit5: string;
  cancelNote: string;

  // COMMUNITY LOCK
  lockedTitle: string;
  lockedDescription: string;
  activate: string;

  // COMMENTS (🔥 TODAS, SIN EXCEPCIÓN)
  viewComments: string;
  hideComments: string;
  loadingComments: string;
  commentPlaceholder: string;
  reply: string;
  thanks: string;
  // EXPLORE
  exploreTitle: string;
  exploreSubtitle: string;
  // LANDING
  heroTitle: string;
  heroSubtitle: string;
  heroCTA: string;
  // LANDING INFO BLOCKS
  realCommunitiesTitle: string;
  realCommunitiesDesc: string;
  deepConversationsTitle: string;
  deepConversationsDesc: string;
  intentionalAccessTitle: string;
  intentionalAccessDesc: string;
  // LANDING HIGHLIGHT
  notSocialTitle: string;
  notSocialDesc: string;
// REGISTER
registerTitle: string;
registerSubtitle: string;
memberTitle: string;
memberDesc: string;
creatorTitle: string;
creatorDesc: string;

tabFeed: string;
tabEvents: string;
tabResources: string;
tabMembers: string;

};

const translations: Record<"es" | "en", Translations> = {
  es: {
    // NAV
    explore: "Explorar",
    login: "Entrar",
    register: "Crear cuenta",
    dashboard: "Dashboard",
    logout: "Salir",

    welcomeMember: "Bienvenido",
    welcomeCreator: "Bienvenido creador",

    // AUTH
    loginTitle: "Bienvenido de nuevo",
    loginSubtitle: "Accede a tu cuenta para continuar",
    email: "Correo electrónico",
    password: "Contraseña",
    loginButton: "Entrar",
    loginError: "Credenciales incorrectas",
    registerButton: "Crear cuenta",

    // MEMBERSHIP
    membershipTitle: "Acceso premium a Umbral",
    membershipIntro:
      "Accede a comunidades profundas, creadores reales y conversaciones con intención.",
    membershipPlan: "Membresía mensual",
    benefit1: "Acceso a comunidades privadas",
    benefit2: "Contenido exclusivo",
    benefit3: "Conversaciones profundas",
    benefit4: "Creadores reales",
    benefit5: "Cancela cuando quieras",
    cancelNote: "Puedes cancelar en cualquier momento",

    // COMMUNITY LOCK
    lockedTitle: "Contenido exclusivo",
    lockedDescription: "Este contenido es solo para miembros premium.",
    activate: "Activar membresía",

    // COMMENTS
    viewComments: "Ver comentarios",
    hideComments: "Ocultar comentarios",
    loadingComments: "Cargando comentarios...",
    commentPlaceholder: "Escribe un comentario...",
    reply: "Responder",
    thanks: "Gracias por tu comentario 🙌",
exploreTitle: "Explora comunidades con intención",
exploreSubtitle: "Aprende, comparte y crece junto a personas reales.",
heroTitle: "Comunidades donde el conocimiento sí importa",
heroSubtitle:
  "Aprende, crea y crece con personas reales. Sin humo. Sin promesas falsas.",
heroCTA: "Explorar comunidades",
realCommunitiesTitle: "Comunidades reales",
realCommunitiesDesc:
  "Personas que saben de lo que hablan. Sin gurús falsos ni humo.",

deepConversationsTitle: "Conversaciones profundas",
deepConversationsDesc:
  "Aquí no se viene a scrollear. Se viene a pensar, escribir y crecer.",

intentionalAccessTitle: "Acceso con intención",
intentionalAccessDesc:
  "El conocimiento valioso se cuida. Por eso algunas comunidades son premium.",
notSocialTitle: "Esto no es una red social",
notSocialDesc:
  "Umbral no está diseñado para likes ni dopamina barata. Está diseñado para aprender, crear y conectar con intención.",
registerTitle: "¿Cómo quieres entrar a Umbral?",
registerSubtitle: "Elige el rol que mejor representa tu intención.",
memberTitle: "Miembro",
memberDesc: "Explora comunidades, participa y aprende con personas reales.",
creatorTitle: "Creador",
creatorDesc: "Crea comunidades y comparte conocimiento con propósito.",

tabFeed: "Feed",
tabEvents: "Eventos",
tabResources: "Recursos",
tabMembers: "Miembros",

  },

  en: {
    // NAV
    explore: "Explore",
    login: "Login",
    register: "Create account",
    dashboard: "Dashboard",
    logout: "Logout",

    welcomeMember: "Welcome",
    welcomeCreator: "Welcome creator",

    // AUTH
    loginTitle: "Welcome back",
    loginSubtitle: "Sign in to continue",
    email: "Email address",
    password: "Password",
    loginButton: "Login",
    loginError: "Invalid credentials",
    registerButton: "Create account",

    // MEMBERSHIP
    membershipTitle: "Premium access to Umbral",
    membershipIntro:
      "Access deep communities, real creators, and meaningful conversations.",
    membershipPlan: "Monthly membership",
    benefit1: "Private communities",
    benefit2: "Exclusive content",
    benefit3: "Deep discussions",
    benefit4: "Real people",
    benefit5: "Cancel anytime",
    cancelNote: "You can cancel anytime",

    // COMMUNITY LOCK
    lockedTitle: "Exclusive content",
    lockedDescription: "This content is for premium members only.",
    activate: "Activate membership",

    // COMMENTS
    viewComments: "View comments",
    hideComments: "Hide comments",
    loadingComments: "Loading comments...",
    commentPlaceholder: "Write a comment...",
    reply: "Reply",
    thanks: "Thanks for your comment 🙌",
exploreTitle: "Explore communities with intention",
exploreSubtitle: "Learn, share, and grow with real people.",
heroTitle: "Communities where knowledge truly matters",
heroSubtitle:
  "Learn, build, and grow with real people. No hype. No false promises.",
heroCTA: "Explore communities",
realCommunitiesTitle: "Real communities",
realCommunitiesDesc:
  "People who actually know what they are talking about. No fake gurus.",

deepConversationsTitle: "Deep conversations",
deepConversationsDesc:
  "This is not a place to scroll endlessly. It’s a place to think and grow.",

intentionalAccessTitle: "Intentional access",
intentionalAccessDesc:
  "Valuable knowledge is protected. That’s why some communities are premium.",
notSocialTitle: "This is not a social network",
notSocialDesc:
  "Umbral is not built for likes or cheap dopamine. It’s built for learning, creating, and intentional connection.",
registerTitle: "How do you want to join Umbral?",
registerSubtitle: "Choose the role that best represents your intention.",
memberTitle: "Member",
memberDesc: "Explore communities and learn with real people.",
creatorTitle: "Creator",
creatorDesc: "Create communities and share knowledge with purpose.",

tabFeed: "Feed",
tabEvents: "Events",
tabResources: "Resources",
tabMembers: "Members",

  },
};

type Lang = "es" | "en";

const LanguageContext = createContext<{
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Translations;
}>({
  lang: "es",
  setLang: () => {},
  t: translations.es,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("es");

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
