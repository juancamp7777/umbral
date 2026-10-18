"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import MarketPredator from "@/components/MarketPredator"; // 🚀 EL RADAR
import {
  ShieldCheck,
  TrendingUp,
  DollarSign,
  BarChart3,
  Zap,
  Activity,
} from "lucide-react";

export default function AdminStats() {
  const [stats, setStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const ADMIN_EMAIL = "juancampos77774444@gmail.com";

  useEffect(() => {
    const checkAdminAndFetch = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || user.email !== ADMIN_EMAIL) {
        router.push("/");
        return;
      }

      try {
        const { data, error } = await supabase.rpc("get_platform_report");
        if (error) throw error;
        setStats(data || []);
      } catch (err) {
        console.error("Error en reporte financiero:", err);
      } finally {
        setLoading(false);
      }
    };

    checkAdminAndFetch();
  }, [router]);

  // Cálculo de totales rápidos para el dashboard
  const totalFees = stats.reduce(
    (acc, row) => acc + Number(row.ganancias_plataforma_5),
    0,
  );
  const totalVentas = stats.reduce(
    (acc, row) => acc + Number(row.total_ventas),
    0,
  );

  if (loading)
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-transparent">
        <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-6 shadow-[0_0_30px_#9333ea]"></div>
        <p className="text-[10px] font-black text-blue-500 uppercase tracking-[1em] animate-pulse">
          Sincronizando Matriz...
        </p>
      </div>
    );

  return (
    <main className="min-h-screen bg-transparent text-white p-6 pt-32 selection:bg-blue-600/30">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* --- HEADER TÁCTICO --- */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/5 pb-10 gap-6">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-blue-600 p-2 rounded-lg shadow-[0_0_15px_#9333ea]">
                <ShieldCheck size={20} className="text-white" />
              </div>
              <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.5em] italic">
                Operador: {ADMIN_EMAIL.split("@")[0]}
              </h4>
            </div>
            <h1 className="text-5xl md:text-7xl font-[1000] italic tracking-tighter uppercase leading-none">
              CENTRO_DE_MANDO
            </h1>
          </div>
          <div className="flex items-center gap-4 bg-white/5 border border-white/10 px-6 py-3 rounded-2xl backdrop-blur-xl">
            <Activity className="text-emerald-500 animate-pulse" size={16} />
            <p className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">
              Suministro de Capital:{" "}
              <span className="text-emerald-500">OPERATIVO</span>
            </p>
          </div>
        </header>

        {/* --- KPI GRID (EL 5% Y EL VOLUMEN) --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#0a0a0a] border border-white/5 p-8 rounded-[40px] relative overflow-hidden group hover:border-blue-500/20 transition-all">
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
              <DollarSign size={40} />
            </div>
            <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-2 italic">
              Tributo Total Acumulado (5%)
            </p>
            <p className="text-5xl font-[1000] italic tracking-tighter text-blue-500">
              ${totalFees.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </p>
          </div>

          <div className="bg-[#0a0a0a] border border-white/5 p-8 rounded-[40px] relative overflow-hidden group hover:border-emerald-500/20 transition-all">
            <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
              <TrendingUp size={40} />
            </div>
            <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-2 italic">
              Total Operaciones Red
            </p>
            <p className="text-5xl font-[1000] italic tracking-tighter text-white">
              {totalVentas} <span className="text-emerald-500">Ventas</span>
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-900/20 to-transparent border border-blue-500/20 p-8 rounded-[40px] flex items-center justify-center">
            <div className="text-center">
              <Zap
                className="text-yellow-500 mx-auto mb-3 animate-bounce"
                size={32}
              />
              <p className="text-[10px] font-black uppercase tracking-widest text-blue-400">
                Eficiencia de Red
              </p>
              <p className="text-2xl font-black italic">99.98%</p>
            </div>
          </div>
        </div>

        {/* --- 🚀 SECCIÓN ALPHA: EL PREDADOR DE MERCADO --- */}
        <section className="pt-12">
          <div className="flex items-center gap-6 mb-10">
            <h2 className="text-2xl font-[1000] italic uppercase tracking-tighter whitespace-nowrap">
              Exfiltración de Competencia
            </h2>
            <div className="h-[1px] w-full bg-gradient-to-r from-blue-600/50 to-transparent"></div>
          </div>

          {/* AQUÍ SE INTEGRA EL COMPONENTE QUE CREAMOS */}
          <MarketPredator />
        </section>

        {/* --- LOG FINANCIERO (TU TABLA REDISEÑADA) --- */}
        <section className="bg-[#0a0a0a] border border-white/5 rounded-[50px] overflow-hidden shadow-2xl">
          <div className="p-10 border-b border-white/5 bg-white/[0.01]">
            <h3 className="text-xs font-[1000] uppercase italic tracking-[0.4em] text-gray-500 flex items-center gap-3">
              <BarChart3 size={16} /> Registro de Transmisiones Financieras
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[9px] font-black uppercase tracking-widest text-gray-600 border-b border-white/5">
                  <th className="px-10 py-6 italic">Periodo de Sincronía</th>
                  <th className="px-10 py-6 italic">
                    Nodo de Origen (Comunidad)
                  </th>
                  <th className="px-10 py-6 text-right italic">
                    Tributo Umbral
                  </th>
                  <th className="px-10 py-6 text-right italic">Estatus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.02]">
                {stats.map((row, i) => (
                  <tr
                    key={i}
                    className="hover:bg-white/[0.01] transition-colors group"
                  >
                    <td className="px-10 py-8 text-xs font-bold text-gray-400 uppercase tracking-widest">
                      {row.mes}
                    </td>
                    <td className="px-10 py-8 font-mono text-[10px] text-blue-500/70 group-hover:text-blue-400 transition-colors uppercase">
                      {row.comunidad_id}
                    </td>
                    <td className="px-10 py-8 text-right text-lg font-black italic tracking-tighter text-white">
                      ${Number(row.ganancias_plataforma_5).toFixed(2)}
                    </td>
                    <td className="px-10 py-8 text-right">
                      <span className="text-[8px] font-black bg-emerald-500/10 text-emerald-500 px-3 py-1 rounded-full border border-emerald-500/20">
                        CONFIRMADO
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FOOTER DE COMANDO */}
        <footer className="pt-20 pb-10 text-center opacity-20">
          <p className="text-[8px] font-mono uppercase tracking-[1em]">
            Umbral Core v2.5 // Operated by Juan Sebastian Campos Malaver
          </p>
        </footer>
      </div>
    </main>
  );
}
