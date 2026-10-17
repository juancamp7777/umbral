"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "sonner";

export default function BunkerUpgradeConsole({
  creatorId,
  currentEnergy,
  lang,
}: any) {
  const [loading, setLoading] = useState<string | null>(null);

  const upgrades = [
    {
      id: "broadcaster",
      name: lang === "es" ? "Broadcaster de Nodos" : "Node Broadcaster",
      cost: 1000,
      icon: "📡",
      desc:
        lang === "es"
          ? "Notificaciones push directas a todos tus miembros"
          : "Direct push notifications to all your members",
      type: "upgrade_bunker",
    },
    {
      id: "private_ia",
      name: lang === "es" ? "Núcleo IA Privado" : "Private AI Core",
      cost: 5000,
      icon: "🧠",
      desc:
        lang === "es"
          ? "Entrena a la IA con tus propios archivos secretos"
          : "Train the AI with your own secret files",
      type: "upgrade_bunker",
    },
    {
      id: "tax_break",
      name:
        lang === "es" ? "Beneficio Fiscal (30 días)" : "Tax Break (30 days)",
      cost: 2000,
      icon: "⚖️",
      desc:
        lang === "es"
          ? "Reduce tu comisión del 5% al 3%"
          : "Reduce your commission from 5% to 3%",
      type: "tax_break",
    },
  ];

  const handleBurn = async (upgrade: any) => {
    if (currentEnergy < upgrade.cost) {
      return toast.error(
        lang === "es" ? "FRECUENCIA INSUFICIENTE" : "INSUFFICIENT FREQUENCY",
      );
    }

    setLoading(upgrade.id);
    const { data, error } = await supabase.rpc("protocol_burn_energy", {
      target_user_id: creatorId,
      burn_amount: upgrade.cost,
      burn_reason: upgrade.id,
      upgrade_type: upgrade.type,
    });

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(
        lang === "es" ? "PROTOCOLO ACTIVADO" : "PROTOCOL ACTIVATED",
      );
      window.location.reload();
    }
    setLoading(null);
  };

  return (
    <section className="bg-[#080808] border border-fuchsia-500/20 p-8 rounded-[40px] shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-10 text-4xl">🛠️</div>
      <h3 className="text-xl font-[1000] italic text-white uppercase tracking-tighter mb-8">
        {lang === "es" ? "Evolución de Búnker" : "Bunker Evolution"}
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {upgrades.map((u) => (
          <div
            key={u.id}
            className="bg-white/[0.02] border border-white/5 p-6 rounded-3xl flex flex-col justify-between group hover:border-fuchsia-500/40 transition-all"
          >
            <div>
              <span className="text-3xl mb-4 block group-hover:scale-125 transition-transform">
                {u.icon}
              </span>
              <h4 className="text-[10px] font-black text-white uppercase tracking-widest mb-2">
                {u.name}
              </h4>
              <p className="text-[8px] text-gray-500 uppercase leading-relaxed mb-6">
                {u.desc}
              </p>
            </div>

            <button
              onClick={() => handleBurn(u)}
              disabled={loading === u.id}
              className={`w-full py-3 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all ${
                currentEnergy >= u.cost
                  ? "bg-fuchsia-600 text-white hover:bg-white hover:text-black shadow-lg"
                  : "bg-white/5 text-gray-700 cursor-not-allowed"
              }`}
            >
              {loading === u.id
                ? "..."
                : `${lang === "es" ? "ACTIVAR" : "ACTIVATE"} (${u.cost}⚡)`}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
