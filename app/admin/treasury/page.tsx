"use client";

import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { useEffect, useState } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
} from "recharts";

export default function AdminTreasury() {
  const { isAdmin, isLoading } = useAuth();
  const [metrics, setMetrics] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function loadTreasury() {
      if (!isAdmin || isLoading) return;

      // 1. Pulso de Capital: Sincronía con la vista de liquidación
      const { data: liqData } = await supabase
        .from("v_platform_liquidation")
        .select("*")
        .single();

      // 2. Historial de Peajes: Protocolo de auditoría de los últimos 50 movimientos
      const { data: txData } = await supabase
        .from("platform_treasury")
        .select(`*, communities(title)`)
        .order("created_at", { ascending: false })
        .limit(50);

      setMetrics(liqData);
      setHistory(txData || []);
      setLoadingData(false);
    }
    loadTreasury();
  }, [isAdmin, isLoading]);

  // 🛰️ PROTOCOLO DE CARGA SILENCIOSA
  if (isLoading || loadingData) return (
    <div className="h-screen bg-[#050505] flex flex-col items-center justify-center">
      <div className="w-16 h-16 border-4 border-emerald-500/10 border-t-emerald-500 rounded-full animate-spin mb-6" />
      <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[1em] animate-pulse">
        Sincronizando Liquidación...
      </p>
    </div>
  );

  const pieData = [
    { name: "Membresías (5%)", value: Number(metrics?.total_membership_fees || 0), color: "#a855f7" },
    { name: "Arbitraje (10%)", value: Number(metrics?.total_p2p_fees || 0), color: "#a855f7" },
    { name: "Nodos Extra ($10)", value: Number(metrics?.total_extra_node_fees || 0), color: "#10b981" },
  ];

  return (
    <main className="min-h-screen bg-transparent text-white p-8 pt-32 selection:bg-emerald-500/30">
      <div className="max-w-7xl mx-auto space-y-12">
        
        {/* HEADER DE MANDO FINANCIERO */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/5 pb-10 gap-6">
          <div>
            <h4 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.5em] mb-4 italic">
              Platform Treasury // Sovereign Control
            </h4>
            <h1 className="text-6xl md:text-8xl font-[1000] italic tracking-tighter uppercase leading-none">
              LIQUIDACIÓN_RED
            </h1>
          </div>
          <div className="relative group">
            <div className="absolute -inset-1 bg-emerald-500/20 rounded-[35px] blur opacity-75 group-hover:opacity-100 transition duration-1000"></div>
            <div className="relative bg-[#0a0a0a] border border-emerald-500/20 p-8 rounded-[30px] text-right">
              <p className="text-[9px] font-black text-emerald-500 uppercase mb-2 tracking-widest">Capital Total Líquido</p>
              <p className="text-5xl font-[1000] italic text-white">
                ${metrics?.total_liquid_capital?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || "0.00"}
                <span className="text-emerald-500 ml-3 text-xl">USD</span>
              </p>
            </div>
          </div>
        </header>

        {/* DASHBOARD GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* DISTRIBUCIÓN DE INGRESOS */}
          <div className="bg-[#0a0a0a] border border-white/5 p-10 rounded-[50px] shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
                <span className="text-4xl">📊</span>
            </div>
            <h3 className="text-xs font-black uppercase tracking-[0.4em] text-gray-500 mb-10 italic">
              // Origen de Fondos
            </h3>
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    innerRadius={70}
                    outerRadius={95}
                    paddingAngle={8}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#000", border: "1px solid #222", borderRadius: "15px", fontSize: "10px", fontWeight: "900" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3 mt-8">
              {pieData.map((item) => (
                <div key={item.name} className="flex justify-between items-center bg-white/[0.02] p-5 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-500">{item.name}</span>
                  <span className="text-base font-black italic" style={{ color: item.color }}>
                    ${item.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* LOG DE TRANSACCIONES EN TIEMPO REAL */}
          <div className="lg:col-span-2 bg-[#0a0a0a] border border-white/5 rounded-[50px] overflow-hidden shadow-2xl flex flex-col">
            <div className="p-10 border-b border-white/5 flex justify-between items-center bg-white/[0.01]">
              <h3 className="text-xs font-black uppercase tracking-[0.4em] text-gray-500 italic">
                // Últimas Inyecciones de Peaje
              </h3>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">SYSTEM_LIVE_FLOW</span>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 custom-scrollbar">
              <table className="w-full text-left">
                <thead className="bg-black/40 text-[9px] font-black uppercase tracking-widest text-gray-600 italic">
                  <tr>
                    <th className="px-10 py-6 text-center">Protocolo</th>
                    <th className="px-10 py-6">Nodo Origen</th>
                    <th className="px-10 py-6">Monto Peaje</th>
                    <th className="px-10 py-6 text-right font-mono">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="text-[11px] font-bold uppercase italic tracking-tight divide-y divide-white/[0.02]">
                  {history.map((tx) => (
                    <tr key={tx.id} className="hover:bg-emerald-500/[0.03] transition-all group">
                      <td className="px-10 py-7 text-center">
                        <span className={`px-4 py-1.5 rounded-full border text-[8px] font-black tracking-widest ${
                          tx.event_type === "ARBITRAGE_FEE" ? "border-purple-500/30 text-purple-400 bg-purple-500/5" : 
                          tx.event_type === "EXTRA_NODE_FEE" ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/5" :
                          "border-blue-500/30 text-blue-400 bg-blue-500/5"
                        }`}>
                          {tx.event_type.replace("_FEE", "")}
                        </span>
                      </td>
                      <td className="px-10 py-7 text-white group-hover:text-emerald-400 transition-colors">
                        {tx.communities?.title || "SISTEMA_CENTRAL"}
                      </td>
                      <td className="px-10 py-7 text-emerald-500 font-[1000] text-lg">
                        +${tx.amount.toFixed(2)}
                      </td>
                      <td className="px-10 py-7 text-right text-gray-600 font-mono text-[9px]">
                        {new Date(tx.created_at).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <footer className="pt-10 opacity-20 text-center">
          <p className="text-[8px] font-mono tracking-[1em] uppercase">
            Umbral Financial Protocol // Operated by Juan Sebastian Campos Malaver // {new Date().getFullYear()}
          </p>
        </footer>
      </div>
    </main>
  );
}