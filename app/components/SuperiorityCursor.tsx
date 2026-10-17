"use client";
import { useEffect, useState } from "react";
import { motion, useSpring, useMotionValue } from "framer-motion"; // ⚡ MOTOR DE INERCIA

export default function SuperiorityCursor() {
  const [isVisible, setIsVisible] = useState(false);

  // Usamos MotionValues para una respuesta instantánea sin re-renders de React
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  // Configuramos el "Muelle" (Spring): Esto le da el efecto de inercia/elasticidad
  const springConfig = { damping: 25, stiffness: 250, mass: 0.5 };
  const cursorX = useSpring(mouseX, springConfig);
  const cursorY = useSpring(mouseY, springConfig);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };

    const onMouseEnter = () => setIsVisible(true);
    const onMouseLeave = () => setIsVisible(false);

    const superioritySection = document.getElementById("superiority-cta");
    if (superioritySection) {
      superioritySection.addEventListener("mousemove", onMouseMove);
      superioritySection.addEventListener("mouseenter", onMouseEnter);
      superioritySection.addEventListener("mouseleave", onMouseLeave);
    }

    return () => {
      if (superioritySection) {
        superioritySection.removeEventListener("mousemove", onMouseMove);
        superioritySection.removeEventListener("mouseenter", onMouseEnter);
        superioritySection.removeEventListener("mouseleave", onMouseLeave);
      }
    };
  }, []);

  if (!isVisible) return null;

  return (
    <motion.div
      className="fixed pointer-events-none z-[10000] -translate-x-1/2 -translate-y-1/2 will-change-transform"
      style={{
        left: cursorX,
        top: cursorY,
      }}
    >
      {/* ⚡ EL RAYO TÁCTICO CON PULSACIÓN */}
      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        exit={{ scale: 0 }}
        whileHover={{ scale: 1.2 }}
      >
        <svg
          width="40"
          height="40"
          viewBox="0 0 24 24"
          className="text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.8)]"
        >
          <path fill="currentColor" d="M13 2L3 14h9l-1 8L21 10h-9l1-8z" />
          {/* Halo de Poder animado */}
          <motion.circle
            cx="12"
            cy="12"
            r="10"
            className="stroke-white/40 fill-none"
            strokeWidth="0.5"
            animate={{ r: [10, 12, 10], opacity: [0.2, 0.5, 0.2] }}
            transition={{ repeat: Infinity, duration: 2 }}
          />
        </svg>
      </motion.div>
    </motion.div>
  );
}
