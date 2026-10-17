"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { motion, AnimatePresence } from "framer-motion"; // ⚡ MOTOR DE FÍSICA INSTALADO

export default function RescateModal({
  isOpen,
  onClose,
  lang,
}: {
  isOpen: boolean;
  onClose: () => void;
  lang: string;
}) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    reason: "",
    energy_requested: 500,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);

    const { error } = await supabase.from("proposals").insert({
      creator_id: user.id,
      title: formData.title,
      description: formData.reason,
      type: "BAILOUT",
      target_user_id: user.id,
      energy_amount: formData.energy_requested,
      status: "OPEN",
    });

    if (!error) {
      alert(
        lang === "es"
          ? "MANIFIESTO_ENVIADO: El enjambre decidirá tu destino."
          : "MANIFEST_SENT: The swarm will decide your fate.",
      );
      onClose();
    } else {
      console.error("❌ ERROR_TRANSMISIÓN:", error.message);
    }
    setLoading(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-hidden">
          {/* 🌑 BACKDROP: Desenfoque orgánico de fondo */}
          <motion.div
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{ opacity: 1, backdropFilter: "blur(15px)" }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            onClick={onClose}
            className="absolute inset-0 bg-black/85"
          />

          {/* 🏗️ MODAL: Física de Grado Industrial */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 100, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.9, y: 50, filter: "blur(5px)" }}
            transition={{
              type: "spring",
              stiffness: 200, // Rigidez del acero
              damping: 25, // Amortiguación para evitar rebote "de juguete"
              mass: 1.2, // Sensación de peso físico
            }}
            className="relative bg-[#0A0A0A] border border-emerald-500/30 w-full max-w-xl rounded-[40px] overflow-hidden shadow-[0_0_80px_rgba(16,185,129,0.15)]"
          >
            {/* HEADER TÁCTICO */}
            <div className="bg-emerald-500/10 p-8 border-b border-emerald-500/20">
              <h2 className="text-2xl font-[1000] italic uppercase tracking-tighter text-white">
                {lang === "es" ? "PROPOSICIÓN_DE_RESCATE" : "RESCUE_PROPOSAL"}
              </h2>
              <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-1">
                {lang === "es"
                  ? "Bailout Fund // Protocolo de Emergencia v1.1"
                  : "Bailout Fund // Emergency Protocol v1.1"}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-10 space-y-8">
              {/* TÍTULO */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-500 uppercase italic">
                  {lang === "es" ? "Título del Manifiesto" : "Manifest Title"}
                </label>
                <input
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:border-emerald-500/50 outline-none transition-all font-bold italic text-white"
                  placeholder={
                    lang === "es"
                      ? "EJ: REINYECCIÓN_DE_NODO_CRÍTICO"
                      : "EG: CRITICAL_NODE_REINJECTION"
                  }
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                />
              </div>

              {/* JUSTIFICACIÓN */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-500 uppercase italic">
                  {lang === "es"
                    ? "Justificación de Rescate"
                    : "Rescue Justification"}
                </label>
                <textarea
                  required
                  rows={4}
                  className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm focus:border-emerald-500/50 outline-none transition-all italic text-white"
                  placeholder={
                    lang === "es" ? "Explica por qué..." : "Explain why..."
                  }
                  onChange={(e) =>
                    setFormData({ ...formData, reason: e.target.value })
                  }
                />
              </div>

              {/* ENERGÍA */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-500 uppercase italic">
                    {lang === "es" ? "Energía Requerida" : "Energy Requested"}
                  </label>
                  <select
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-sm font-black text-emerald-500 outline-none italic"
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        energy_requested: parseInt(e.target.value),
                      })
                    }
                  >
                    <option value="500">
                      500 ⚡ ({lang === "es" ? "Básico" : "Basic"})
                    </option>
                    <option value="1500">
                      1500 ⚡ ({lang === "es" ? "Refuerzo" : "Reinforcement"})
                    </option>
                    <option value="5000">
                      5000 ⚡ (
                      {lang === "es" ? "Reconstrucción" : "Reconstruction"})
                    </option>
                  </select>
                </div>
              </div>

              {/* BOTONES CON INTERACCIÓN */}
              <div className="flex gap-4 pt-6">
                <motion.button
                  whileHover={{ scale: 0.98, opacity: 0.8 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-8 py-4 border border-white/10 rounded-2xl text-[10px] font-black uppercase italic text-gray-400"
                >
                  {lang === "es" ? "Abortar_Misión" : "Abort_Mission"}
                </motion.button>
                <motion.button
                  whileHover={{
                    scale: 1.02,
                    boxShadow: "0px 0px 20px rgba(16, 185, 129, 0.4)",
                  }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-8 py-4 bg-emerald-500 text-black rounded-2xl text-[10px] font-[1000] uppercase shadow-[0_0_30px_rgba(16,185,129,0.3)] italic"
                >
                  {loading
                    ? "..."
                    : lang === "es"
                      ? "INICIAR_PROPUESTA"
                      : "START_PROPOSAL"}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
