"use client";
import { tL } from "@/lib/languages";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext"; // 🚀 Importación del Núcleo

export default function ExecutionScore({ userId }: { userId: string }) {
  const { lang } = useLang(); // 🔗 Conexión al estado global
  const [score, setScore] = useState<number>(100);
  const [grade, setGrade] = useState("AAA");

  useEffect(() => {
    const fetchScore = async () => {
      const { data } = await supabase
        .from("v_execution_capital_metrics")
        .select("capital_score")
        .eq("user_id", userId)
        .single();

     if (data) {
  const s = data.capital_score;
  setScore(s);
  
  if (s >= 95) setGrade("AAA+");
  else if (s >= 85) setGrade("AAA");
  else if (s >= 70) setGrade("B");
  else {
    // Aplicamos la traducción al estado de baja eficiencia
    setGrade(tL(lang, "C (DISIPACIÓN)", "C (DISSIPATION)"));
  }
}
    };

    fetchScore();
    // Suscribirse a cambios para que el score baje en tiempo real
    const channel = supabase
      .channel("score_update")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "system_logs" },
        fetchScore,
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, lang]); // 🚀 <--- AQUÍ ESTÁ EL REEMPLAZO EXACTO

  const colorMap: any = {
    "AAA+": "text-emerald-400 border-emerald-500/30",
    AAA: "text-blue-400 border-blue-500/30",
    B: "text-yellow-400 border-yellow-500/30",
    "C (DISIPACIÓN)": "text-red-500 border-red-500/30",
  };

  return (
    <div
      className={`p-6 border-2 rounded-2xl bg-black/40 backdrop-blur-md ${colorMap[grade] || colorMap["AAA"]}`}
    >
      <div className="flex justify-between items-end">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-50 mb-1">
            {tL(lang, "CAPITAL DE EJECUCIÓN", "EXECUTION CAPITAL")}
          </p>
          <h2 className="text-4xl font-[1000] tracking-tighter italic">
            {score}%
          </h2>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-50">
            {tL(lang, "GRADO", "GRADE")}
          </p>
          <p className="text-2xl font-black italic">{grade}</p>
        </div>
      </div>
      <div className="mt-4 h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
        <div
          className="h-full bg-current transition-all duration-1000"
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
