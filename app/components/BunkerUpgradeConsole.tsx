"use client";
import { tL } from "@/lib/languages";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "sonner";
import { useWallet } from "@/context/WalletContext";

export default function BunkerUpgradeConsole({
  creatorId,
  currentEnergy,
  lang,
}: any) {
  const [loading, setLoading] = useState<string | null>(null);
  const wallet = useWallet();
  // La energía real es la de la billetera única (no la que mande la pantalla que lo usa)
  const energyNow = wallet.loaded ? wallet.energy : Number(currentEnergy || 0);

  const upgrades = [
    {
      id: "broadcaster",
      name: tL(lang, "Broadcaster de Nodos", "Node Broadcaster"),
      cost: 1000,
      icon: "📡",
      desc:
        tL(lang, "Notificaciones push directas a todos tus miembros", "Direct push notifications to all your members"),
      type: "upgrade_bunker",
    },
    {
      id: "private_ia",
      name: tL(lang, "Núcleo IA Privado", "Private AI Core"),
      cost: 5000,
      icon: "🧠",
      desc:
        tL(lang, "Entrena a la IA con tus propios archivos secretos", "Train the AI with your own secret files"),
      type: "upgrade_bunker",
    },
    {
      id: "tax_break",
      name:
        tL(lang, "Beneficio Fiscal (30 días)", "Tax Break (30 days)"),
      cost: 2000,
      icon: "⚖️",
      desc:
        tL(lang, "Reduce tu comisión del 5% al 3%", "Reduce your commission from 5% to 3%"),
      type: "tax_break",
    },
  ];

  const handleBurn = async (upgrade: any) => {
    if (energyNow < upgrade.cost) {
      return toast.error(
        tL(lang, "Te faltan {n} de energía para esta mejora.", "You need {n} more energy for this upgrade.").replace(
          "{n}",
          String(upgrade.cost - energyNow),
        ),
      );
    }

    setLoading(upgrade.id);
    // El servidor pone el precio, revisa que seas creador y descuenta en un solo paso
    const { data, error } = await supabase.rpc("buy_bunker_upgrade", { p_code: upgrade.id });

    if (error) {
      const msg = String(error.message || "");
      toast.error(
        msg.includes("ENERGIA_INSUFICIENTE")
          ? tL(lang, "No te alcanza la energía para esta mejora.", "You don't have enough energy for this upgrade.")
          : msg.includes("SOLO_CREADORES")
            ? tL(lang, "Las mejoras son para quienes tienen una comunidad.", "Upgrades are for community owners.")
            : tL(lang, "No se pudo activar la mejora. Inténtalo de nuevo.", "The upgrade couldn't be activated. Try again."),
      );
    } else if ((data as any)?.status === "YA_ACTIVA") {
      toast.info(tL(lang, "Esa mejora ya está activa.", "That upgrade is already active."));
    } else {
      toast.success(tL(lang, "Mejora activada.", "Upgrade activated."));
      wallet.refresh();
    }
    setLoading(null);
  };

  return (
    <section className="bg-[#080808] border border-fuchsia-500/20 p-8 rounded-[40px] shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-10 text-4xl">🛠️</div>
      <h3 className="text-xl font-[1000] italic text-white uppercase tracking-tighter mb-8">
        {tL(lang, "Evolución de Búnker", "Bunker Evolution")}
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
                energyNow >= u.cost
                  ? "bg-fuchsia-600 text-white hover:bg-white hover:text-black shadow-lg"
                  : "bg-white/5 text-gray-700 cursor-not-allowed"
              }`}
            >
              {loading === u.id
                ? "..."
                : `${tL(lang, "ACTIVAR", "ACTIVATE")} (${u.cost}⚡)`}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
