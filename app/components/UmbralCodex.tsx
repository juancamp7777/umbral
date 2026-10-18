"use client";
import { tL } from "@/lib/languages";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import { motion, AnimatePresence } from "framer-motion";

// 📂 DICCIONARIO BILINGÜE DE INTENCIONES (Traducción 100% Dinámica)
const intentsMap: any = {
  // --- PROTOCOLOS DE SEGURIDAD (LOS NUEVOS) ---
  ESCANEO: {
    es: "AUDITORÍA ACTIVA: Escaneando vulnerabilidades en el nodo local. Buscando inyecciones SQL.",
    en: "ACTIVE AUDIT: Scanning local node for vulnerabilities. Searching for SQL injection traces.",
  },
  BLINDAJE: {
    es: "PROTOCOLO DE PERSISTENCIA: Reforzando muros de fuego. Cifrado RSA-4096 activado.",
    en: "PERSISTENCE PROTOCOL: Reinforcing firewalls. RSA-4096 encryption activated.",
  },
  SECURITY: {
    es: "MONITOR DE SEGURIDAD: Analizando integridad de paquetes y tráfico sospechoso.",
    en: "SECURITY MONITOR: Analyzing packet integrity and suspicious traffic.",
  },
  PAYPAL: {
    es: "VINCULANDO NODO FIAT: Estableciendo protocolo seguro.",
    en: "LINKING FIAT NODE: Establishing secure protocol.",
  },
  ARSENAL: {
    es: "SISTEMA DE ARSENAL: Cargando herramientas de Grado-A.",
    en: "ARSENAL SYSTEM: Loading Grade-A tools.",
  },
  TRANSMISIONES: {
    es: "SINTONIZANDO FRECUENCIA: Conectando con el pulso de red.",
    en: "TUNING FREQUENCY: Connecting to network pulse.",
  },
  COMUNICACIONES: {
    es: "ENLACE ESTABLECIDO: Abriendo canales del búnker.",
    en: "LINK ESTABLISHED: Opening bunker channels.",
  },
  MISIONES: {
    es: "OBJETIVOS DE RED: Cargando protocolos de despliegue.",
    en: "NETWORK OBJECTIVES: Loading deployment protocols.",
  },
  NODOS: {
    es: "MAPA DE AUTORIDAD: Visualizando topología de nodos.",
    en: "AUTHORITY MAP: Viewing node topology.",
  },
  CONSEJO: {
    es: "CÁMARA DEL CONSEJO: Accediendo al núcleo maestro.",
    en: "COUNCIL CHAMBER: Accessing master core.",
  },
  COUNCIL: {
    es: "CÁMARA DEL CONSEJO: Accediendo al núcleo maestro.",
    en: "COUNCIL CHAMBER: Accessing master core.",
  },
  BÓVEDA: {
    es: "BÓVEDA DE PROTOCOLOS: Asegurando soberanía digital.",
    en: "PROTOCOL VAULT: Securing digital sovereignty.",
  },
  VAULT: {
    es: "BÓVEDA DE PROTOCOLOS: Asegurando soberanía digital.",
    en: "PROTOCOL VAULT: Securing digital sovereignty.",
  },
  ARBITRAJE: {
    es: "ANALIZANDO CONVERGENCIAS: Detectando brechas de valor.",
    en: "ANALYZING CONVERGENCES: Detecting value gaps.",
  },
  CONVERGENCIAS: {
    es: "ANALIZANDO CONVERGENCIAS: Detectando brechas de valor.",
    en: "ANALYZING CONVERGENCES: Detecting value gaps.",
  },
  PDF: {
    es: "EXTRACCIÓN DE DATOS: Descargando manifiesto técnico PDF.",
    en: "DATA EXTRACTION: Downloading technical PDF manifest.",
  },
  DESCARGAR: {
    es: "EXTRACCIÓN DE DATOS: Descargando manifiesto técnico.",
    en: "DATA EXTRACTION: Downloading technical manifest.",
  },
  COPIAR: {
    es: "DATOS ALMACENADOS: El rastro digital ha sido copiado.",
    en: "DATA STORED: Digital trace has been copied.",
  },
  PADDLE: {
    es: "PASARELA DE PAGO: Iniciando protocolo de suscripción.",
    en: "PAYMENT GATEWAY: Starting subscription protocol.",
  },
  UPGRADE: {
    es: "PASARELA DE PAGO: Iniciando expansión de cuenta.",
    en: "PAYMENT GATEWAY: Starting account expansion.",
  },

  P2P_SYNC: {
    es: "RESILIENCIA P2P: Nodo principal comprometido. Activando red de respaldo distribuida.",
    en: "P2P RESILIENCE: Main node compromised. Activating distributed backup network.",
  },
  LOCKDOWN: {
    es: "PROTOCOLO DE CONGELACIÓN: Intento de intrusión detectado. Cifrando activos en búnker frío.",
    en: "LOCKDOWN PROTOCOL: Intrusion attempt detected. Encrypting assets in cold storage.",
  },
  AUDIT: {
    es: "SENTINEL AUDIT: Escaneando perímetros. Buscando inyecciones SQL y Backdoors de tipo Arachnid.",
    en: "SENTINEL AUDIT: Scanning perimeters. Searching for SQL injections and Arachnid backdoors.",
  },
  TELEGRAM_ALERT: {
    es: "REPORTE DE ASALTO: Transmitiendo datos del atacante al Arquitecto vía Telegram.",
    en: "ASSAULT REPORT: Transmitting attacker data to the Architect via Telegram.",
  },
};

export default function UmbralCodex() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { lang } = useLang();

  const [briefing, setBriefing] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const intelligenceMap: any = {
    "/": {
      es: "NÚCLEO CENTRAL: Monitoreo de la Colmena.",
      en: "CENTRAL CORE: Hive monitoring.",
    },
    academia: {
      es: "ACADEMIA: Sincronizando conocimientos. Nodo FIAT activo.",
      en: "ACADEMY: Syncing knowledge. FIAT Node active.",
    },
    explore: {
      es: "EXPLORACIÓN: Analizando Soberanía de Valor Real.",
      en: "EXPLORATION: Analyzing Real Value Sovereignty.",
    },
    vault: {
      es: "BÓVEDA: Resguardando activos y soberanía Web3.",
      en: "VAULT: Safeguarding assets and Web3 sovereignty.",
    },
    arsenal: {
      es: "ARSENAL: Herramientas de grado-A. Oráculo en línea.",
      en: "ARSENAL: Grade-A tools. Oracle online.",
    },
    convergencias: {
      es: "MATRIZ: Buscando ineficiencias de mercado.",
      en: "MATRIX: Searching for market inefficiencies.",
    },
    transmisiones: {
      es: "TRANSMISIONES: Monitoreando el flujo de datos.",
      en: "TRANSMISSIONS: Monitoring data flow.",
    },
    misiones: {
      es: "MISIONES: Ejecutando protocolos operativos.",
      en: "MISSIONS: Executing operational protocols.",
    },
    nodos: {
      es: "NODOS: Analizando jerarquía y estatus de red.",
      en: "NODES: Analyzing network hierarchy and status.",
    },
    consejo: {
      es: "CONSEJO: Accediendo a protocolos de gobernanza.",
      en: "COUNCIL: Accessing governance protocols.",
    },
  };

  useEffect(() => {
    setIsVisible(true);
    setIsMinimized(false);

    const userRole = (user as any)?.role || "member";
    const userCredits = (user as any)?.credits || 0;

    // 🛰️ LÓGICA DE MENSAJE BASE
    const updateBaseMessage = () => {
      let msg = "";
      if (userRole === "admin") {
        msg =
          lang === "es"
            ? `>>> ARQUITECTO PRIMARIO: SECTOR ${pathname.toUpperCase()} BAJO VIGILANCIA.`
            : `>>> PRIMARY ARCHITECT: SECTOR ${pathname.toUpperCase()} UNDER SURVEILLANCE.`;
      } else if (userCredits === 5) {
        msg =
          tL(lang, ">>> BIENVENIDA: 5 unidades de energía activas.", ">>> WELCOME: 5 energy units active.");
      } else {
        const pathKey =
          Object.keys(intelligenceMap).find((key) => pathname.includes(key)) ||
          "/";
        msg = tL(lang, intelligenceMap[pathKey].es, intelligenceMap[pathKey].en);
      }
      setBriefing(msg);
    };

    updateBaseMessage();

    // 👂 OÍDO GLOBAL BILINGÜE
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const btn =
        target.closest("button") ||
        target.closest("a") ||
        target.closest(".cursor-pointer");

      if (btn) {
        const btnText = btn.textContent?.toUpperCase().trim() || "";
        const matchedKey = Object.keys(intentsMap).find((key) =>
          btnText.includes(key),
        );

        if (matchedKey) {
          const liveMsg = tL(lang, intentsMap[matchedKey].es, intentsMap[matchedKey].en);
          setIsMinimized(false);
          setIsProcessing(true);
          setBriefing(
            `>>> ${tL(lang, "ACCIÓN DETECTADA", "ACTION DETECTED")}: ${liveMsg}`,
          );

          setTimeout(() => {
            setIsProcessing(false);
            updateBaseMessage(); // Volver al mensaje de sector
            setIsMinimized(true);
          }, 6000);
        }
      }
    };

    window.addEventListener("click", handleGlobalClick);
    const timer = setTimeout(() => setIsMinimized(true), 12000);

    return () => {
      window.removeEventListener("click", handleGlobalClick);
      clearTimeout(timer);
    };
  }, [pathname, user, lang]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          onClick={() => setIsMinimized(!isMinimized)}
          initial={{ opacity: 0, x: -50 }}
          animate={{
            opacity: 1,
            x: 0,
            width: isMinimized ? "45px" : "340px",
            height: isMinimized ? "45px" : "auto",
          }}
          className="fixed bottom-10 left-10 z-[9999] cursor-pointer pointer-events-auto"
        >
          <div
            className={`relative bg-black/95 backdrop-blur-2xl border-l-4 ${isMinimized ? "border-emerald-500/20" : "border-emerald-500"} p-4 rounded-r-2xl border border-white/5 overflow-hidden transition-all duration-500 shadow-2xl`}
          >
            {isProcessing && !isMinimized && (
              <motion.div
                initial={{ top: "-10%" }}
                animate={{ top: "110%" }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className="absolute left-0 w-full h-[2px] bg-emerald-400 shadow-[0_0_15px_#10b981] z-10 opacity-60"
              />
            )}
            <div className="flex items-center gap-3">
              <div
                className={`w-2 h-2 rounded-full shadow-[0_0_15px_#10b981] ${isMinimized ? "bg-emerald-500/30" : "bg-emerald-500 animate-pulse"}`}
              />
              {!isMinimized && (
                <span className="text-[9px] text-emerald-500 font-black uppercase tracking-[0.4em] italic">
                  Codex_v4.6_Omni
                </span>
              )}
            </div>
            {!isMinimized && (
              <motion.p
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-[10px] text-gray-100 font-mono mt-3 leading-relaxed uppercase italic tracking-wider"
              >
                {briefing}
              </motion.p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
