"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import SystemBroadcast from "@/components/SystemBroadcast";
import { motion, AnimatePresence } from "framer-motion"; // ⚡ MOTOR DE ALTA GAMA

export default function ArbitrageTerminal({ user, lang }: any) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [protocolAccepted, setProtocolAccepted] = useState(false);

  useEffect(() => {
    const fetchOrders = async () => {
      const { data } = await supabase
        .from("void_market_orders")
        .select(`*, seller:profiles(display_name, avatar_url)`)
        .eq("status", "OPEN")
        .order("created_at", { ascending: false });
      setOrders(data || []);
      setLoading(false);
    };
    fetchOrders();
  }, []);

  const handleBuyEnergy = (order: any) => {
    const target = `/membership?type=P2P_ENERGY&orderId=${order.id}&price=${order.price_usd}`;
    window.location.assign(target);
  };

  return (
    <>
      <AnimatePresence>
        {!protocolAccepted && (
          <SystemBroadcast
            lang={lang} // ⚡ Sincronización de idioma inyectada
            onAccept={() => setProtocolAccepted(true)}
          />
        )}
      </AnimatePresence>

      <motion.section
        initial={false}
        animate={{
          filter: protocolAccepted ? "blur(0px)" : "blur(40px)",
          scale: protocolAccepted ? 1 : 0.95,
          opacity: protocolAccepted ? 1 : 0.5,
        }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="bg-[#050505] border border-blue-500/20 rounded-[40px] p-10 shadow-2xl relative overflow-hidden"
      >
        {/* 🔮 EFECTO DE ESCANEO RADAR EVOLUCIONADO */}
        <motion.div
          animate={{ y: [-100, 800], opacity: [0, 1, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent z-10"
        />

        <header className="flex justify-between items-end mb-12 border-b border-white/5 pb-8">
          <div>
            <h3 className="text-2xl font-[1000] italic uppercase tracking-tighter text-white">
              {lang === "es" ? "TERMINAL DE ARBITRAJE" : "ARBITRAGE TERMINAL"}
            </h3>
            <p className="text-[9px] font-black text-blue-500 uppercase tracking-[0.4em] italic">
              {lang === "es"
                ? "Libro de Órdenes P2P // Liquidez Alpha"
                : "P2P Order Book // Alpha Liquidity"}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-mono text-emerald-500 animate-pulse">
              ● LIVE_FEED
            </span>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-separate border-spacing-y-3">
            <thead>
              <tr className="text-[8px] font-black uppercase tracking-[0.3em] text-gray-600 italic">
                <th className="px-6 py-2">
                  {lang === "es" ? "OPERADOR" : "OPERATOR"}
                </th>
                <th className="px-6 py-2">
                  {lang === "es" ? "VOLUMEN (⚡)" : "VOLUME (⚡)"}
                </th>
                <th className="px-6 py-2">
                  {lang === "es" ? "PUREZA (PoIE)" : "PURITY (PoIE)"}
                </th>
                <th className="px-6 py-2">
                  {lang === "es" ? "PRECIO (USD)" : "PRICE (USD)"}
                </th>
                <th className="px-6 py-2 text-right">
                  {lang === "es" ? "ACCIÓN" : "ACTION"}
                </th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {orders.map((order, i) => (
                <motion.tr
                  key={order.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={protocolAccepted ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: i * 0.1 }} // Efecto de cascada
                  className="bg-white/[0.02] border border-white/5 hover:bg-blue-600/5 transition-all group"
                >
                  <td className="px-6 py-5 rounded-l-2xl border-y border-l border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center font-black text-[10px] border border-blue-500/30 text-blue-400">
                        {order.seller?.display_name?.[0] || "U"}
                      </div>
                      <span className="font-bold uppercase italic tracking-tighter text-white">
                        {order.seller?.display_name || "Unknown_Node"}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-5 border-y border-white/5 text-blue-400 font-black italic">
                    {order.energy_amount}⚡
                  </td>
                  <td className="px-6 py-5 border-y border-white/5">
                    <span
                      className={`px-3 py-1 rounded-md font-black text-[9px] border ${
                        order.poie_score_at_sale >= 90
                          ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-400"
                          : "bg-blue-500/10 border-blue-500/50 text-blue-400"
                      }`}
                    >
                      GRADE_{order.poie_score_at_sale >= 90 ? "AAA+" : "B"}
                    </span>
                  </td>
                  <td className="px-6 py-5 border-y border-white/5 font-black text-white text-lg">
                    ${order.price_usd}
                  </td>
                  <td className="px-6 py-5 rounded-r-2xl border-y border-r border-white/5 text-right">
                    <motion.button
                      whileHover={{
                        scale: 1.05,
                        backgroundColor: "#9333ea",
                        color: "#fff",
                      }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleBuyEnergy(order)}
                      className="bg-white text-black px-6 py-2 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all shadow-lg"
                    >
                      {lang === "es" ? "COMPRAR_FLUJO" : "BUY_FLOW"}
                    </motion.button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        <footer className="mt-12 pt-8 border-t border-white/5 flex justify-between items-center opacity-40">
          <p className="text-[7px] font-mono uppercase tracking-[0.4em]">
            Network_Fee: 10% // Liquidity_Protocol: Enabled
          </p>
          <p className="text-[7px] font-mono uppercase tracking-[0.4em]">
            Sovereignty_Index: Stable
          </p>
        </footer>
      </motion.section>
    </>
  );
}
