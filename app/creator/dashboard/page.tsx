"use client";

import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import BunkerUpgradeConsole from "../../components/BunkerUpgradeConsole";
import BunkerBrain from "../../components/BunkerBrain";
import { useEffect, useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { useLang } from "@/context/LanguageContext";
// --- TARJETA ESTILO UMBRAL ---
function StatCard({ title, value, detail, color = "blue" }: any) {
  const colors: any = {
    blue: "border-blue-500/20 text-blue-500",
    emerald: "border-emerald-500/20 text-emerald-500",
    purple: "border-purple-500/20 text-purple-400",
  };

  return (
    <div
      className={`bg-[#0a0a0a] border ${colors[color]} p-8 rounded-[30px] transition-all hover:scale-[1.02] relative overflow-hidden group`}
    >
      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
        <span className="text-4xl italic font-black">◈</span>
      </div>
      <p className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-600 mb-2">
        {title}
      </p>
      <p className="text-4xl font-[1000] italic tracking-tighter text-white">
        {value}
      </p>
      <p className="text-[8px] font-mono text-gray-700 uppercase tracking-widest mt-4 italic">
        {detail}
      </p>
    </div>
  );
}

export default function CreatorDashboard() {
  const { user, isLoading } = useAuth();
  const [balance, setBalance] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [energyEarned, setEnergyEarned] = useState(0);
  const [loadingData, setLoadingData] = useState(true);
  const [timeRange, setTimeRange] = useState<"day" | "week" | "month">("week");
  const { lang } = useLang(); // <--- INYECTAR ESTO
  const [availableEnergy, setAvailableEnergy] = useState(0);
  const [isPriority, setIsPriority] = useState(false);
  useEffect(() => {
    // 2. REEMPLAZA TU FUNCIÓN ACTUAL POR ESTA VERSIÓN RECALIBRADA:
    async function loadFinancialData() {
      if (!user) return;
      try {
        setLoadingData(true); // Iniciamos escaneo

        // --- BLOQUE NUEVO: CÁLCULO DE ENERGÍA NETA ---
        // A. Obtener total de likes que ha recibido el creador (cada uno vale 10⚡)
        const { count: likesCount } = await supabase
          .from("post_likes")
          .select("id", { count: "exact", head: true })
          .eq("author_id", user.id);

        // B. Obtener total de energía quemada en upgrades
        const { data: burnedData } = await supabase
          .from("energy_burn_logs")
          .select("amount")
          .eq("user_id", user.id);

        const totalBurned =
          burnedData?.reduce((acc: number, log: any) => acc + log.amount, 0) ||
          0;

        // C. Sincronización de Energía Neta
        const netEnergy = Number(likesCount || 0) * 10 + totalBurned;
        setAvailableEnergy(netEnergy);
        // ---------------------------------------------

        // 1. Balance Real (Tu lógica original)
        const { data: balanceData } = await supabase
          .from("creator_balances")
          .select("*")
          .eq("creator_id", user.id)
          .maybeSingle();
        setBalance(balanceData);

        // 2. Transacciones (Tu lógica original)
        const { data: transactionsData } = await supabase
          .from("creator_transactions")
          .select("*")
          .eq("creator_id", user.id)
          .order("created_at", { ascending: true });
        setTransactions(transactionsData || []);

        // 3. Energía Facturada (Tu lógica original)
        const { data: energyLogs } = await supabase
          .from("energy_logs")
          .select("amount")
          .eq("user_id", user.id)
          .gt("amount", 0)
          .like("reason", "Venta:%");

        if (energyLogs) {
          const total = energyLogs.reduce(
            (acc: number, log: any) => acc + log.amount,
            0,
          );
          setEnergyEarned(total);
        }
      } catch (err) {
        console.error("ERROR EN NODO FINANCIERO:", err);
      } finally {
        setLoadingData(false);
      }
    }

    if (!isLoading && user) loadFinancialData();
  }, [user, isLoading]);

  // --- LÓGICA DE PROCESAMIENTO DE GRÁFICO ---
  const chartData = useMemo(() => {
    const dataMap: Record<string, number> = {};
    const now = new Date();

    transactions.forEach((t) => {
      const date = new Date(t.created_at);
      let key = "";

      if (timeRange === "day")
        key = date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
      else if (timeRange === "week")
        key = date.toLocaleDateString([], { weekday: "short" });
      else
        key = date.toLocaleDateString([], { day: "2-digit", month: "short" });

      dataMap[key] = (dataMap[key] || 0) + Number(t.amount);
    });

    return Object.entries(dataMap).map(([name, total]) => ({ name, total }));
  }, [transactions, timeRange]);

  if (isLoading || loadingData)
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center">
        <p className="text-blue-500 font-black tracking-[1em] animate-pulse uppercase text-xs">
          {lang === "es"
            ? "Sincronizando Capital..."
            : "Synchronizing Capital..."}
        </p>
      </div>
    );

  return (
    <main className="min-h-screen bg-transparent text-white p-8 pt-32 selection:bg-blue-600/30">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* HEADER TÁCTICO */}
        <header className="flex justify-between items-end border-b border-white/5 pb-10">
          <div>
            <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.5em] mb-2 italic">
              Creator Command Node
            </h4>
            <h1 className="text-5xl font-[1000] italic tracking-tighter uppercase">
              {lang === "es" ? "OPERACIONES_" : "OPERATIONS_"}
            </h1>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-black text-gray-600 uppercase italic">
              ID_NODO: {user?.id?.slice(0, 8)}
            </p>
            <p className="text-[8px] font-mono text-emerald-500 uppercase tracking-widest mt-1">
              Status: Operational
            </p>
          </div>
        </header>

        {/* TARJETAS DE ESTADO */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatCard
            title={lang === "es" ? "Balance Disponible" : "Available Balance"}
            value={`$${balance?.available_balance || 0}`}
            detail={lang === "es" ? "USD Líquido" : "Liquid USD"}
            color="emerald"
          />
          <StatCard
            title={lang === "es" ? "Total Histórico" : "All-Time Total"}
            value={`$${balance?.total_earned || 0}`}
            detail={lang === "es" ? "Capital Generado" : "Generated Capital"}
            color="blue"
          />
          <StatCard
            title={lang === "es" ? "Energía Facturada" : "Billed Energy"}
            value={`${energyEarned}⚡`}
            detail={
              lang === "es" ? "Rayos por Protocolos" : "Bolts from Protocols"
            }
            color="purple"
          />
          <StatCard
            title={lang === "es" ? "Nodos Vendidos" : "Nodes Sold"}
            value={transactions.length}
            detail={
              lang === "es" ? "Transacciones Totales" : "Total Transactions"
            }
            color="blue"
          />
        </div>

        {/* ⚡ INYECCIÓN TÁCTICA: CONSOLA DE EVOLUCIÓN ⚡ */}
        <div className="mt-12 animate-in fade-in slide-in-from-bottom-4 duration-1000">
          <BunkerUpgradeConsole
            creatorId={user.id}
            currentEnergy={availableEnergy}
            lang={lang}
          />

          {/* 🔥 PEGA EL CEREBRO DEL BÚNKER JUSTO AQUÍ 🔥 */}
          {availableEnergy >= 5000 && (
            <div className="mt-12 animate-in zoom-in duration-1000">
              <BunkerBrain creatorId={user.id} lang={lang} />
            </div>
          )}
        </div>
        {/* --- SECCIÓN DE ANALÍTICA DE CRECIMIENTO --- */}
        <section className="bg-[#0a0a0a] border border-white/5 rounded-[40px] p-8 md:p-12 shadow-2xl">
          <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-6">
            <div>
              <h3 className="text-xl font-[1000] italic uppercase tracking-tighter">
                {lang === "es" ? "Crecimiento de Red" : "Network Growth"}
              </h3>
              <p className="text-[9px] text-gray-600 font-black uppercase tracking-[0.3em] mt-1">
                {lang === "es"
                  ? "Flujo de capital entrante"
                  : "Inbound Capital Flow"}
              </p>
            </div>

            {/* SELECTOR DE TIEMPO */}
            <div className="flex bg-black p-1 rounded-xl border border-white/10">
              {(["day", "week", "month"] as const).map((range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-6 py-2 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${timeRange === range ? "bg-blue-600 text-white shadow-lg" : "text-gray-500 hover:text-white"}`}
                >
                  {range === "day" ? "24h" : range === "week" ? "7d" : "30d"}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#9333ea" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#9333ea" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#ffffff05"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  stroke="#4b5563"
                  fontSize={8}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontWeight: "bold", letterSpacing: "0.1em" }}
                />
                <YAxis
                  stroke="#4b5563"
                  fontSize={8}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `$${value}`}
                  tick={{ fontWeight: "bold" }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#050505",
                    border: "1px solid #ffffff10",
                    borderRadius: "15px",
                    fontSize: "10px",
                  }}
                  itemStyle={{ color: "#9333ea", fontWeight: "bold" }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#9333ea"
                  strokeWidth={4}
                  fillOpacity={1}
                  fill="url(#colorTotal)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* LOG DE TRANSACCIONES */}
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 italic">
              {lang === "es"
                ? "--- Historial de Transmisión ---"
                : "--- Transmission History ---"}
            </h2>
            <div className="h-[1px] flex-1 bg-white/5"></div>
          </div>

          {transactions.length === 0 ? (
            <div className="bg-white/[0.02] border border-dashed border-white/10 rounded-[30px] p-20 text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-700 italic">
                {lang === "es"
                  ? "No se detectan flujos de capital"
                  : "No capital flows detected"}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden bg-[#0a0a0a] border border-white/5 rounded-[30px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-[9px] font-black uppercase tracking-widest text-gray-500 italic">
                    <th className="p-6">{lang === "es" ? "Fecha" : "Date"}</th>
                    <th className="p-6">
                      {lang === "es" ? "Protocolo" : "Protocol"}
                    </th>
                    <th className="p-6">{lang === "es" ? "Valor" : "Value"}</th>
                    <th className="p-6 text-right">
                      {lang === "es" ? "Estatus" : "Status"}
                    </th>
                  </tr>
                </thead>
                <tbody className="text-xs font-bold uppercase italic tracking-tighter">
                  {transactions
                    .slice()
                    .reverse()
                    .map((t) => (
                      <tr
                        key={t.id}
                        className="border-b border-white/[0.02] hover:bg-white/[0.01] transition-colors group"
                      >
                        <td className="p-6 text-gray-500 font-mono text-[10px] group-hover:text-blue-500 transition-colors">
                          {new Date(t.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-6 text-white group-hover:translate-x-2 transition-transform duration-500">
                          {t.type}
                        </td>
                        <td className="p-6 text-emerald-500 font-black">
                          ${t.amount}
                        </td>
                        <td className="p-6 text-right">
                          <span className="bg-blue-500/10 text-blue-500 px-4 py-1.5 rounded-full text-[8px] font-black tracking-widest border border-blue-500/20">
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
