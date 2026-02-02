"use client";

import { createContext, useContext, useState } from "react";

type Lang = "es" | "en";

const texts = {
  es: {
realCommunitiesTitle: "Comunidades reales",
realCommunitiesDesc:
  "Personas que saben de lo que hablan. Sin gurús falsos ni humo.",

deepConversationsTitle: "Conversaciones profundas",
deepConversationsDesc:
  "Aquí no se viene a scrollear. Se viene a pensar, escribir y crecer.",

intentionalAccessTitle: "Acceso con intención",
intentionalAccessDesc:
  "El conocimiento valioso se cuida. Por eso algunas comunidades son premium.",

notSocialTitle: "Umbral no es una red social",
notSocialDesc:
  "Es un espacio para quienes se toman el aprendizaje en serio. Si eso resuena contigo, estás en el lugar correcto.",

/* ================= LANDING EXTRA ================= */
valueRealTitle: "Comunidades reales",
valueRealDesc:
  "Personas que saben de lo que hablan. Sin gurús falsos ni humo.",

valueDeepTitle: "Conversaciones profundas",
valueDeepDesc:
  "Aquí no se viene a scrollear. Se viene a pensar, escribir y crecer.",

valueIntentTitle: "Acceso con intención",
valueIntentDesc:
  "El conocimiento valioso se cuida. Por eso algunas comunidades son premium.",

editorialTitle: "Umbral no es una red social",
editorialDesc:
  "Es un espacio para quienes se toman el aprendizaje en serio. Si eso resuena contigo, estás en el lugar correcto.",
   

 /* ================= HEADER ================= */
    explore: "Explorar",
    login: "Entrar",
    register: "Crear cuenta",
    dashboard: "Dashboard",
    logout: "Salir",
    welcomeMember: "Bienvenido, miembro",
    welcomeCreator: "Bienvenido, creador",

    /* ================= LANDING ================= */
    heroTitle: "Comunidades donde el conocimiento sí importa",
    heroSubtitle:
      "Aprende, crea y crece con personas reales. Sin humo. Sin promesas falsas.",
    heroCTA: "Explorar comunidades",

    /* ================= EXPLORE ================= */
    exploreTitle: "Explora las comunidades",
    exploreSubtitle:
      "Elige el espacio donde quieres aprender, crear y aportar valor.",

    /* ================= COMMUNITY ================= */
    lockedTitle: "Contenido exclusivo",
    lockedDescription:
      "Esta comunidad es parte del ecosistema premium de Umbral.",
    activate: "Activar membresía",

    noPosts: "Aún no hay conversaciones. Sé la primera voz.",
    loadingPosts: "Cargando conversaciones…",

    viewComments: "Ver conversación",
    hideComments: "Ocultar conversación",
    loadingComments: "Cargando respuestas…",
    commentPlaceholder: "Aporta algo que ayude a avanzar la conversación…",
    reply: "Responder",
    thanks: "Gracias por aportar a la conversación",

    /* ================= AUTH ================= */
    email: "Correo electrónico",
    password: "Contraseña",
    loginButton: "Entrar",
    registerButton: "Crear cuenta",
    creatorProfile: "Perfil de creador",
    memberProfile: "Perfil de miembro",

    /* ================= MEMBERSHIP ================= */
    membershipTitle: "Acceso premium a Umbral",
    membershipSubtitle:
      "Contenido exclusivo, comunidades privadas y conversaciones reales.",
    membershipPrice: "$29 USD / mes",
    membershipCTA: "Suscribirme",
  },

  en: {
 
realCommunitiesTitle: "Real communities",
realCommunitiesDesc:
  "People who actually know what they’re talking about. No fake gurus. No hype.",

deepConversationsTitle: "Deep conversations",
deepConversationsDesc:
  "This is not a place to scroll. It’s a place to think, write, and grow.",

intentionalAccessTitle: "Intentional access",
intentionalAccessDesc:
  "Valuable knowledge is protected. That’s why some communities are premium.",

notSocialTitle: "Umbral is not a social network",
notSocialDesc:
  "It’s a space for people who take learning seriously. If that resonates with you, you’re in the right place.",

/* ================= LANDING EXTRA ================= */
valueRealTitle: "Real communities",
valueRealDesc:
  "People who actually know what they’re talking about. No fake gurus. No hype.",

valueDeepTitle: "Deep conversations",
valueDeepDesc:
  "This is not a place to scroll endlessly. It’s a place to think, write, and grow.",

valueIntentTitle: "Intentional access",
valueIntentDesc:
  "Valuable knowledge is protected. That’s why some communities are premium.",

editorialTitle: "Umbral is not a social network",
editorialDesc:
  "It’s a space for people who take learning seriously. If that resonates with you, you’re in the right place.",
  

 /* ================= HEADER ================= */
    explore: "Explore",
    login: "Login",
    register: "Create account",
    dashboard: "Dashboard",
    logout: "Logout",
    welcomeMember: "Welcome, member",
    welcomeCreator: "Welcome, creator",

    /* ================= LANDING ================= */
    heroTitle: "Communities where knowledge truly matters",
    heroSubtitle:
      "Learn, build, and grow with real people. No hype. No false promises.",
    heroCTA: "Explore communities",

    /* ================= EXPLORE ================= */
    exploreTitle: "Explore communities",
    exploreSubtitle:
      "Choose the space where you want to learn, build, and add value.",

    /* ================= COMMUNITY ================= */
    lockedTitle: "Exclusive content",
    lockedDescription:
      "This community is part of the Umbral premium ecosystem.",
    activate: "Activate membership",

    noPosts: "No conversations yet. Be the first voice.",
    loadingPosts: "Loading conversations…",

    viewComments: "View conversation",
    hideComments: "Hide conversation",
    loadingComments: "Loading replies…",
    commentPlaceholder:
      "Add something that moves the conversation forward…",
    reply: "Reply",
    thanks: "Thanks for contributing to the conversation",

    /* ================= AUTH ================= */
    email: "Email address",
    password: "Password",
    loginButton: "Login",
    registerButton: "Create account",
    creatorProfile: "Creator profile",
    memberProfile: "Member profile",

    /* ================= MEMBERSHIP ================= */
    membershipTitle: "Premium access to Umbral",
    membershipSubtitle:
      "Exclusive content, private communities, and real conversations.",
    membershipPrice: "$29 USD / month",
    membershipCTA: "Subscribe",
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
