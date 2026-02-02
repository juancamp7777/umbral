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
  email: string;
  password: string;
  loginButton: string;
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
};

const translations: Record<"es" | "en", Translations> = {
  es: {
  explore: "Explorar",
  login: "Entrar",
  register: "Crear cuenta",
  dashboard: "Dashboard",
  logout: "Salir",

  loginTitle: "Bienvenido de nuevo",
  loginSubtitle: "Accede a tu cuenta para continuar.",
  email: "Correo electrónico",
  password: "Contraseña",
  loginButton: "Entrar",
  loginError: "Credenciales incorrectas",

  membershipTitle: "Acceso premium a Umbral",
  membershipIntro:
    "Accede a comunidades profundas, creadores reales y conversaciones con intención.",
  membershipPlan: "Membresía mensual",
  benefit1: "Acceso a comunidades privadas",
  benefit2: "Contenido exclusivo de expertos",
  benefit3: "Eventos y sesiones en vivo",
  benefit4: "Participación en conversaciones reales",
  benefit5: "Soporte prioritario",
  cancelNote: "Cancela cuando quieras",

  lockedTitle: "Contenido exclusivo",
  lockedDescription:
    "Este contenido es solo para miembros activos de Umbral.",
  activate: "Activar membresía",
},
  en: {
    explore: "Explore",
    login: "Login",
    register: "Create account",
    dashboard: "Dashboard",
    logout: "Logout",

    welcomeMember: "Welcome, member",
    welcomeCreator: "Welcome, creator",

    loginTitle: "Sign in to Umbral",
    email: "Email address",
    password: "Password",
    loginButton: "Login",
    registerButton: "Create account",

    membershipTitle: "Premium access to Umbral",
    membershipIntro:
      "Access deep communities, curated content, and real conversations.",
    membershipPlan: "Umbral Membership",
    benefit1: "Access to premium communities",
    benefit2: "Exclusive content",
    benefit3: "Deep discussions",
    benefit4: "Support independent creators",
    benefit5: "Cancel anytime",
    cancelNote: "You can cancel your subscription at any time.",

    lockedTitle: "Exclusive content",
    lockedDescription:
      "This content is available only to premium members.",
    activate: "Activate membership",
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

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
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
