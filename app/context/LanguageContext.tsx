"use client";
import { createContext, useContext, useState } from "react";

type Lang = "es" | "en";

const texts = {
  es: {
    membershipTitle: "Entrar a Umbral",
    membershipIntro:
      "Umbral es un espacio cuidado. Aquí no se consume contenido: se construye conocimiento en comunidad.",
    membershipPlan: "Membresía Umbral",
    benefit1: "Acceso completo a todas las comunidades",
    benefit2: "Participación real en conversaciones",
    benefit3: "Contenido creado por personas reales",
    benefit4: "Apoyo directo a los creadores",
    benefit5: "Un ecosistema justo y sin ruido",
    cancelNote:
      "Cancela cuando quieras. Aquí no se venden promesas, se construyen procesos reales.",
  },
  en: {
    membershipTitle: "Join Umbral",
    membershipIntro:
      "Umbral is a curated space. Here you don’t consume content — you build knowledge in community.",
    membershipPlan: "Umbral Membership",
    benefit1: "Full access to all communities",
    benefit2: "Real participation in conversations",
    benefit3: "Content created by real people",
    benefit4: "Direct support to creators",
    benefit5: "A fair ecosystem without noise",
    cancelNote:
      "Cancel anytime. No promises are sold here — real processes are built.",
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
