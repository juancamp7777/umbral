"use client";
import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

const hexagonStyle = {
  clipPath: "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)",
};

export default function SkillTreeModule({ stats, lang, executionData }: any) {
  const userEnergy = (stats?.totalLikes || 0) * 10;
  const isGodMode = Number(userEnergy) >= 100000;

  const [activeEffect, setActiveEffect] = useState<number | null>(null);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [modalPosition, setModalPosition] = useState<"center" | "right">(
    "center",
  );
  const [particles, setParticles] = useState<any[]>([]);

  const nodes = [
    {
      id: 1,
      name: lang === "es" ? "NODO_GÉNESIS" : "GENESIS_NODE",
      requirement: 0,
      icon: "🌑",
      desc:
        lang === "es"
          ? "Sincronización inicial completada. El búnker reconoce tu firma digital."
          : "Initial sync complete. Bunker recognizes your digital signature.",
    },
    {
      id: 2,
      name: lang === "es" ? "NODO_RESONANCIA" : "RESONANCE_NODE",
      requirement: 100,
      icon: "📡",
      desc:
        lang === "es"
          ? "Tu frecuencia de datos ahora es capaz de alterar transmisiones externas."
          : "Your data frequency is now capable of altering external transmissions.",
    },
    {
      id: 3,
      name: lang === "es" ? "NODO_AUTORIDAD" : "AUTHORITY_NODE",
      requirement: 500,
      icon: "◈",
      desc:
        lang === "es"
          ? "Protocolos de seguridad de nivel Maestro desbloqueados. Eres la ley."
          : "Master-level security protocols unlocked. You are the law.",
    },
    {
      id: 4,
      name: lang === "es" ? "NODO_SOBERANÍA" : "SOVEREIGNTY_NODE",
      requirement: 1000,
      icon: "🛡️",
      desc:
        lang === "es"
          ? "Identidad inmutable. El sistema no puede borrar tu rastro."
          : "Immutable identity. The system cannot erase your trace.",
    },
    {
      id: 5,
      name: lang === "es" ? "NODO_ARQUITECTO" : "ARCHITECT_NODE",
      requirement: 2000,
      icon: "📐",
      desc:
        lang === "es"
          ? "Permiso para reescribir flujos de datos en tiempo real."
          : "Permission to rewrite data flows in real-time.",
    },
    {
      id: 6,
      name: lang === "es" ? "NODO_LEVIATÁN" : "LEVIATHAN_NODE",
      requirement: 5000,
      icon: "🌊",
      desc:
        lang === "es"
          ? "Tu consumo de energía es masivo. Eres un depredador en la red."
          : "Your energy consumption is massive. You are a predator in the network.",
    },
    {
      id: 7,
      name: lang === "es" ? "NODO_ORÁCULO" : "ORACLE_NODE",
      requirement: 10000,
      icon: "👁️",
      desc:
        lang === "es"
          ? "Acceso a la visión total. Ves lo que el sistema intenta ocultar."
          : "Access to total vision. You see what the system tries to hide.",
    },
    {
      id: 8,
      name: lang === "es" ? "NODO_SINGULARIDAD" : "SINGULARITY_NODE",
      requirement: 20000,
      icon: "⚛️",
      desc:
        lang === "es"
          ? "La realidad digital colapsa a tu alrededor. Eres el centro de la red."
          : "Digital reality collapses around you. You are the center of the network.",
    },
    {
      id: 9,
      name: lang === "es" ? "MODO_DIOS // ALPHA" : "GOD_MODE // ALPHA",
      requirement: 100000,
      icon: "☣️",
      desc:
        lang === "es"
          ? "CONTROL TOTAL. EL BÚNKER ES TU VOLUNTAD. NADA ESCAPA A TU PODER."
          : "TOTAL CONTROL. THE BUNKER IS YOUR WILL. NOTHING ESCAPES YOUR POWER.",
    },
  ];

  const handleNodeClick = useCallback(
    (node: any) => {
      const isUnlocked = Number(userEnergy) >= Number(node.requirement);
      if (!isUnlocked) return;

      setActiveEffect(node.id);
      setSelectedNode(node);
      setModalPosition("center");

      setTimeout(() => {
        setModalPosition("right");
      }, 600);

      const newParticles = Array.from({ length: node.id === 9 ? 60 : 25 }).map(
        (_, i) => ({
          id: Math.random(),
          x: (Math.random() - 0.5) * 1000, // Más expansión
          y: (Math.random() - 0.5) * 1000,
          color:
            node.id === 9
              ? Math.random() > 0.5
                ? "#FFD700"
                : "#FF0000" // Rojo más vivo (#FF0000) para que no se pierda
              : node.id >= 6
                ? "#a855f7"
                : "#00f2ff",
        }),
      );

      setParticles(newParticles);
      setTimeout(() => {
        setActiveEffect(null);
        setParticles([]);
      }, 1000);
    },
    [userEnergy],
  );

  return (
    <motion.section
      animate={{
        // 🔥 El fondo ahora es un objeto de estilos para permitir gradientes
        background:
          activeEffect === 9
            ? "radial-gradient(circle, #000000 0%, #000000 100%)" // Negro total en click Dios
            : `radial-gradient(circle at center, ${
                isGodMode
                  ? "#2a0000"
                  : userEnergy >= 10000
                    ? "#002a00"
                    : userEnergy >= 5000
                      ? "#1a0030"
                      : "#000a20"
              } 0%, ${
                isGodMode
                  ? "#050000"
                  : userEnergy >= 10000
                    ? "#000500"
                    : userEnergy >= 5000
                      ? "#050005"
                      : "#020205"
              } 100%)`,

        // ⚡ Vibración de pantalla (Screen Shake)
        x: activeEffect === 9 ? [0, -5, 5, -5, 5, 0] : 0,
      }}
      transition={{
        background: { duration: 1.5, ease: "easeInOut" }, // Transición suave de colores
        x: { duration: 0.4 },
      }}
      className="relative pb-60 min-h-screen w-full overflow-x-hidden pt-20 font-sans transition-colors duration-700"
    >
      <AnimatePresence>
        {activeEffect && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.4, 0] }}
              className={`fixed inset-0 z-[100] pointer-events-none ${
                activeEffect === 9
                  ? "bg-[radial-gradient(circle,rgba(255,215,0,0.3)_0%,rgba(127,0,0,0.5)_100%)]"
                  : "bg-white/10"
              }`}
            />
            <div className="fixed inset-0 z-[110] pointer-events-none">
              {particles.map((p) => (
                <motion.div
                  key={p.id}
                  initial={{ x: "50vw", y: "50vh", scale: 1.5 }}
                  animate={{
                    x: `calc(50vw + ${p.x}px)`,
                    y: `calc(50vh + ${p.y}px)`,
                    scale: 0,
                  }}
                  transition={{ duration: 0.8 }}
                  className="absolute w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: p.color,
                    boxShadow: `0 0 15px ${p.color}`,
                    filter: "brightness(1.5)", // 🔥 Esto hace que brillen de verdad
                  }}
                />
              ))}
            </div>
          </>
        )}
      </AnimatePresence>

      <div className="relative max-w-6xl mx-auto px-4">
        <div className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-white/5 -translate-x-1/2 z-0 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-blue-500/20 via-purple-500/20 to-red-500/20 animate-pulse" />
        </div>

        <div className="space-y-44 relative z-10">
          {nodes.map((node) => {
            const isUnlocked = Number(userEnergy) >= Number(node.requirement);
            return (
              <div
                key={node.id}
                className="relative flex flex-col items-center"
              >
                <motion.div
                  whileHover={{ scale: 1.2, rotate: 5 }}
                  whileTap={{ scale: 0.8 }}
                  onClick={() => handleNodeClick(node)}
                  style={hexagonStyle}
                  className={`cursor-pointer w-28 h-28 p-[3px] transition-all duration-500 ${isUnlocked ? (node.id === 9 ? "bg-red-600 shadow-[0_0_60px_red]" : "bg-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.5)]") : "bg-gray-800 opacity-30"}`}
                >
                  <div
                    style={hexagonStyle}
                    className="w-full h-full flex items-center justify-center text-4xl bg-[#050505]"
                  >
                    {isUnlocked ? node.icon : "🔒"}
                  </div>
                </motion.div>
                {/* ⚡ INDICADOR DE COSTO TÁCTICO */}
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  className="mt-4 flex flex-col items-center gap-1"
                >
                  {!isUnlocked ? (
                    <div
                      className={`flex items-center gap-1 px-3 py-1 rounded-full border text-[10px] font-black tracking-tighter shadow-lg transition-all duration-500 ${
                        Number(userEnergy) >= node.requirement
                          ? "border-cyan-500/50 bg-cyan-950/20 text-cyan-400 shadow-cyan-900/20"
                          : "border-red-500/30 bg-red-950/10 text-red-600/60 animate-pulse"
                      }`}
                    >
                      <span className="opacity-70">REQ:</span>
                      <span>{node.requirement.toLocaleString()}</span>
                      <span className="text-[8px]">⚡</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 px-3 py-1 text-[9px] font-bold text-white/30 uppercase tracking-[0.2em]">
                      <span className="text-blue-500">●</span>{" "}
                      {lang === "es" ? "Sincronizado" : "Synced"}
                    </div>
                  )}
                </motion.div>
                <div className="absolute top-1/2 left-[120%] -translate-y-1/2 w-80 pointer-events-none hidden lg:block">
                  <h4
                    className={`text-xs font-black tracking-[.3em] uppercase ${isUnlocked ? "text-white" : "text-gray-700"}`}
                  >
                    {node.name}
                  </h4>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AnimatePresence>
        {selectedNode && (
          <motion.div
            key={selectedNode.id}
            initial={{ opacity: 0, scale: 0.8, x: "-50%", left: "50%" }}
            animate={{
              opacity: 1,
              scale: 1,
              left: modalPosition === "center" ? "50%" : "85%",
              x: modalPosition === "center" ? "-50%" : "-50%",
            }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ type: "spring", stiffness: 100, damping: 15 }}
            className={`fixed top-1/2 -translate-y-1/2 z-[200] max-w-sm w-full p-8 border ${selectedNode.id === 9 ? "border-yellow-500 bg-red-950/40 shadow-[0_0_50px_rgba(255,215,0,0.2)]" : "border-blue-500/50 bg-blue-950/40 shadow-2xl"} rounded-3xl overflow-hidden backdrop-blur-xl`}
            onClick={() => setSelectedNode(null)}
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-scan" />
            <p className="text-[9px] text-gray-500 mb-2 tracking-[.5em]">
              DATA_EXTRACT_ID: {selectedNode.id}
            </p>
            <h2
              className={`text-xl font-black mb-3 italic tracking-tighter ${selectedNode.id === 9 ? "text-yellow-500 animate-pulse" : "text-white"}`}
            >
              {selectedNode.name}
            </h2>
            <p className="text-[11px] text-gray-200 leading-relaxed uppercase font-bold tracking-tight mb-6">
              {selectedNode.desc}
            </p>
            <div className="text-[9px] text-gray-600 border-t border-white/10 pt-4 flex justify-between">
              <span>ADN_SYNC: OK</span>
              <span className="animate-pulse cursor-pointer text-white">
                {lang === "es" ? "[ CERRAR ]" : "[ CLOSE ]"}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        /* 🛰️ EFECTO DE ESCANEO LÁSER (Para el Modal) */
        @keyframes scan {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
        .animate-scan {
          animation: scan 2s infinite linear;
        }

        /* ⚛️ PULSO DEL REACTOR (Para que el fondo respire) */
        @keyframes reactor-pulse {
          0% {
            opacity: 0.8;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.03);
          }
          100% {
            opacity: 0.8;
            transform: scale(1);
          }
        }
        .animate-reactor {
          animation: reactor-pulse 4s infinite ease-in-out;
        }
      `}</style>
    </motion.section>
  );
}
