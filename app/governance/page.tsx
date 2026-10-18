"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";

// 🏛️ Definimos las interfaces para sellar los errores de tipos
interface ProposalStats {
  proposal_id: string;
  total_yes_weight: number;
  total_no_weight: number;
}

interface Proposal {
  id: string;
  title: string;
  description: string;
  energy_amount: number;
  status: string;
  creator_id: string;
  profiles: { username: string };
  stats?: ProposalStats;
}

export default function GovernancePage() {
  const { user } = useAuth();
  const [proposals, setProposals] = useState<Proposal[]>([]); // Tipo asignado aquí
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProposals();
  }, []);

  async function fetchProposals() {
    const { data: statsData } = await supabase
      .from("v_proposal_results")
      .select("*");

    const { data: fullData } = await supabase
      .from("proposals")
      .select("*, profiles:creator_id(username)")
      .order("created_at", { ascending: false });

    // 🛰️ CORRECCIÓN: Tipamos los parámetros 'p' y 's' para eliminar el error
    const combined = (fullData as any[])?.map((p: any) => ({
      ...p,
      stats: (statsData as ProposalStats[])?.find(
        (s: ProposalStats) => s.proposal_id === p.id,
      ),
    }));

    setProposals(combined || []);
    setLoading(false);
  }

  const handleVote = async (proposalId: string, type: "YES" | "NO") => {
    if (!user) return;

    const { data, error } = await supabase.rpc("cast_governance_vote", {
      p_proposal_id: proposalId,
      p_vote_type: type,
    });

    if (error) {
      alert(`ERROR_DE_AUTORIDAD: ${error.message}`);
    } else {
      alert(`PULSO_REGISTRADO: Has aplicado ${data.weight_applied} de poder.`);
      fetchProposals();
    }
  };

  if (loading) return <div className="min-h-screen bg-transparent" />;

  return (
    <main className="min-h-screen bg-transparent text-white p-8 pt-32 selection:bg-emerald-500/30">
      <div className="max-w-6xl mx-auto space-y-16">
        {/* TITULAR DE COMANDO */}
        <header className="border-l-4 border-emerald-500 pl-8">
          <h4 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.6em] mb-2 italic">
            Network Governance // Energy Weighted Voting
          </h4>
          <h1 className="text-7xl font-[1000] italic tracking-tighter uppercase leading-none">
            COLISEO_DE_VOTOS
          </h1>
        </header>

        {/* GRILLA DE PROPUESTAS */}
        <div className="grid grid-cols-1 gap-12">
          {proposals.map((prop) => {
            // ... dentro del map de proposals ...
            const totalWeight =
              (Number(prop.stats?.total_yes_weight) || 0) +
              (Number(prop.stats?.total_no_weight) || 0);

            // 🛡️ Blindamos el acceso a stats con el operador '?' y aseguramos fallback a 0
            const yesPercent =
              totalWeight > 0
                ? ((Number(prop.stats?.total_yes_weight) || 0) / totalWeight) *
                  100
                : 0;

            const noPercent =
              totalWeight > 0
                ? ((Number(prop.stats?.total_no_weight) || 0) / totalWeight) *
                  100
                : 0;

            return (
              <div
                key={prop.id}
                className="bg-[#0A0A0A] border border-white/5 rounded-[40px] p-10 relative overflow-hidden group"
              >
                {/* Indicador de Estado */}
                <div className="absolute top-0 right-10 bg-emerald-500 text-black px-6 py-2 rounded-b-2xl text-[10px] font-black uppercase italic">
                  STATUS_{prop.status}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                  <div className="space-y-6">
                    <div>
                      <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest italic">
                        // MANIFIESTO_BY_{prop.profiles?.username}
                      </span>
                      <h2 className="text-3xl font-[1000] italic uppercase tracking-tighter mt-2">
                        {prop.title}
                      </h2>
                    </div>
                    <p className="text-gray-400 text-sm leading-relaxed italic border-l border-white/10 pl-6">
                      {prop.description}
                    </p>
                    <div className="flex items-center gap-4 bg-white/5 w-fit px-6 py-3 rounded-2xl border border-white/5">
                      <span className="text-xl">⚡</span>
                      <div>
                        <p className="text-[8px] font-black text-gray-500 uppercase">
                          Rescate Solicitado
                        </p>
                        <p className="text-sm font-black text-emerald-500">
                          {prop.energy_amount} ENERGÍA
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* TELEMETRÍA DE VOTACIÓN */}
                  <div className="bg-black/40 rounded-3xl p-8 border border-white/5 flex flex-col justify-center space-y-8">
                    <div className="space-y-4">
                      <div className="flex justify-between text-[10px] font-black uppercase italic">
                        <span className="text-emerald-500">
                          Aceptación ({yesPercent.toFixed(1)}%)
                        </span>
                        <span className="text-red-500">
                          Rechazo ({noPercent.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-4 w-full bg-white/5 rounded-full flex overflow-hidden border border-white/5">
                        <div
                          style={{ width: `${yesPercent}%` }}
                          className="bg-emerald-500 transition-all duration-1000 shadow-[0_0_20px_rgba(16,185,129,0.5)]"
                        />
                        <div
                          style={{ width: `${noPercent}%` }}
                          className="bg-red-500 transition-all duration-1000 shadow-[0_0_20px_rgba(239,68,68,0.5)]"
                        />
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <button
                        onClick={() => handleVote(prop.id, "YES")}
                        className="flex-1 py-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-[10px] font-black text-emerald-500 uppercase hover:bg-emerald-500 hover:text-black transition-all"
                      >
                        RESPALDAR_NODO
                      </button>
                      <button
                        onClick={() => handleVote(prop.id, "NO")}
                        className="flex-1 py-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-[10px] font-black text-red-500 uppercase hover:bg-red-500 hover:text-black transition-all"
                      >
                        DENEGAR_RESCATE
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {proposals.length === 0 && (
            <div className="py-20 text-center opacity-30 italic font-black uppercase tracking-[1em]">
              SIN_PROPUESTAS_ACTIVAS_EN_EL_RADAR
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
