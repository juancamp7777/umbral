"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AccessTerminal() {
  const [text, setText] = useState("");
  const [step, setStep] = useState(0);
  const [input, setInput] = useState("");
  const [lang, setLang] = useState<"es" | "en">("es");
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const router = useRouter();

  const content = {
    es: {
      manifesto: [
        "> [ SYSTEM ]: INICIANDO PROTOCOLO UMBRAL OS...",
        "> [ INFO ]: DETECTANDO OPERADOR...",
        "> [ WARN ]: LAS PLATAFORMAS ACTUALES SON CEMENTERIOS DE ATENCIÓN.",
        "> [ INFO ]: ESTO NO ES UNA COMUNIDAD. ES INFRAESTRUCTURA DE GRADO-A.",
        "> [ INFO ]: ESTÁS ENTRANDO EN LA BOLSA DE VALORES DE CONOCIMIENTO.",
        "> [ SYSTEM ]: ¿ACEPTAS LA DIRECTIVA DE SOBERANÍA? (S/N)",
      ],
      access:
        "> [ ACCESS ]: CONCEDIDO. REDIRECCIONANDO A CAPA DE INTERFAZ...\n",
      error: "> [ ERROR ]: ACCESO DENEGADO. NO ERES UN OPERADOR.\n",
      confirmChar: "s",
    },
    en: {
      manifesto: [
        "> [ SYSTEM ]: INITIALIZING UMBRAL OS PROTOCOL...",
        "> [ INFO ]: DETECTING OPERATOR...",
        "> [ WARN ]: CURRENT PLATFORMS ARE ATTENTION CEMETERIES.",
        "> [ INFO ]: THIS IS NOT A COMMUNITY. IT IS GRADE-A INFRASTRUCTURE.",
        "> [ INFO ]: YOU ARE ENTERING THE KNOWLEDGE STOCK EXCHANGE.",
        "> [ SYSTEM ]: DO YOU ACCEPT THE SOVEREIGNTY DIRECTIVE? (Y/N)",
      ],
      access: "> [ ACCESS ]: GRANTED. REDIRECTING TO INTERFACE LAYER...\n",
      error: "> [ ERROR ]: ACCESS DENIED. YOU ARE NOT AN OPERATOR.\n",
      confirmChar: "y",
    },
  };

  // 1. PROTOCOLO DE RECONOCIMIENTO (Evita repetición)
  useEffect(() => {
    const hasAccess = localStorage.getItem("umbral_access_granted");
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    const browserLang = navigator.language.startsWith("es") ? "es" : "en";

    setLang(savedLang || browserLang);

    if (hasAccess === "true") {
      setIsAuthorized(true);
      router.replace("/home");
    } else {
      setIsAuthorized(false);
    }
  }, [router]);

  // 2. EJECUCIÓN DEL MANIFIESTO (Solo si no está autorizado)
  useEffect(() => {
    if (isAuthorized === false) {
      const manifesto = content[lang].manifesto;
      if (step < manifesto.length) {
        const timeout = setTimeout(() => {
          setText((prev) => prev + manifesto[step] + "\n");
          setStep(step + 1);
        }, 800);
        return () => clearTimeout(timeout);
      }
    }
  }, [step, lang, isAuthorized]);

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = input.toLowerCase().trim();
    const isAccepted =
      cmd === content[lang].confirmChar ||
      (lang === "es" && cmd === "s") ||
      (lang === "en" && cmd === "y");

    if (isAccepted) {
      // GUARDAR ACCESO PERMANENTE
      localStorage.setItem("umbral_access_granted", "true");

      setText((prev) => prev + content[lang].access);

      const terminalElement = document.getElementById("terminal-container");
      if (terminalElement) {
        terminalElement.style.transition = "opacity 0.8s ease";
        terminalElement.style.opacity = "0";
      }

      setTimeout(() => {
        router.push("/home");
      }, 1000);
    } else {
      setText((prev) => prev + content[lang].error);
      setTimeout(() => (window.location.href = "https://google.com"), 1500);
    }
  };

  // Pantalla de carga negra mientras verifica el acceso
  if (isAuthorized === null || isAuthorized === true) {
    return <div className="min-h-screen bg-[#050505]" />;
  }

  return (
    <div className="min-h-screen bg-black text-[#00FF41] font-mono p-8 flex flex-col justify-center items-center">
      <div id="terminal-container" className="max-w-2xl w-full relative z-10">
        <pre className="whitespace-pre-wrap leading-relaxed text-[12px] md:text-[14px]">
          {text}
        </pre>
        {step === content[lang].manifesto.length && (
          <form onSubmit={handleCommand} className="flex mt-4 animate-pulse">
            <span className="mr-2">{">"}</span>
            <input
              autoFocus
              className="bg-transparent outline-none border-none text-[#00FF41] w-full uppercase"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1}
            />
          </form>
        )}
      </div>
      {/* EFECTO CRT */}
      <div className="fixed inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] opacity-20" />
      <style jsx global>{`
        body {
          background-color: black;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}
