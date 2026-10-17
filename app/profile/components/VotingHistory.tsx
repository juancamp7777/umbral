"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function VotingHistory({ userId }: { userId: string }) {
  const [votes, setVotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMyVotes() {
      const { data } = await supabase
        .from("proposal_votes")
        .select(
          `
          weight,
          vote_type,
          created_at,
          proposals (title, status)
        `,
        )
        .eq("voter_id", userId)
        .order("created_at", { ascending: false });

      setVotes(data || []);
      setLoading(false);
    }
    fetchMyVotes();
  }, [userId]);

  if (loading)
    return <div className="animate-pulse h-20 bg-white/5 rounded-2xl" />;

  return (
    <div className="space-y-6">
      <h3 className="text-xs font-[1000] italic uppercase tracking-[0.3em] text-emerald-500">
        // Registro_de_Autoridad_Ponderada
      </h3>

      <div className="grid gap-4">
        {votes.map((v, i) => (
          <div
            key={i}
            className="bg-white/5 border border-white/10 p-5 rounded-3xl flex justify-between items-center group hover:border-emerald-500/30 transition-all"
          >
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase text-gray-500 italic">
                {v.proposals?.title || "Propuesta_Eliminada"}
              </p>
              <div className="flex items-center gap-3">
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${v.vote_type === "YES" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}
                >
                  VOTO_{v.vote_type}
                </span>
                <span className="text-[10px] text-gray-400 font-mono">
                  PESO: {v.weight}⚡
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[8px] font-bold text-gray-600 uppercase">
                {new Date(v.created_at).toLocaleDateString()}
              </p>
              <p className="text-[9px] font-black text-white italic uppercase">
                {v.proposals?.status}
              </p>
            </div>
          </div>
        ))}

        {votes.length === 0 && (
          <p className="text-[10px] text-gray-600 italic uppercase py-4">
            Sin actividad de gobernanza registrada.
          </p>
        )}
      </div>
    </div>
  );
}
