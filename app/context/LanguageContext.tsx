"use client";
import { createContext, useContext, useState } from "react";

type Lang = "es" | "en";

const texts = {
  es: {
    // HEADER
    explore: "Explorar",
    login: "Entrar",
    register: "Crear cuenta",
    dashboard: "Panel",
    logout: "Salir",

    // LANDING
    heroTitle: "Un espacio para conversaciones con sentido",
    heroSubtitle:
      "Comunidades reales, personas reales, conocimiento sin ruido.",

    // EXPLORE
    exploreTitle: "Explorar comunidades",
    exploreSubtitle:
      "Encuentra espacios donde las ideas se construyen con intención.",

    // COMMUNITY
    recentPosts: "Conversaciones recientes",
    noPosts: "Aún no hay publicaciones. Sé la primera voz.",
    lockedTitle: "Contenido exclusivo",
    lockedCta: "Activar membresía",

    // LOGIN
    loginTitle: "Entrar a Umbral",
    email: "Correo",
    password: "Contraseña",
    loginButton: "Entrar",

    // REGISTER
    registerTitle: "Crear cuenta",
  },

  en: {
    // HEADER
    explore: "Explore",
    login: "Login",
    register: "Create account",
    dashboard: "Dashboard",
    logout: "Logout",

    // LANDING
    heroTitle: "A space for meaningful conversations",
    heroSubtitle:
      "Real communities, real people, knowledge without noise.",

    // EXPLORE
    exploreTitle: "Explore communities",
    exploreSubtitle:
      "Find spaces where ideas are built with intention.",

    // COMMUNITY
    recentPosts: "Recent conversations",
    noPosts: "No posts yet. Be the first voice.",
    lockedTitle: "Exclusive content",
    lockedCta: "Activate membership",

    // LOGIN
    loginTitle: "Enter Umbral",
    email: "Email",
    password: "Password",
    loginButton: "Login",

    // REGISTER
    registerTitle: "Create account",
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
