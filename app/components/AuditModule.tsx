"use client";
import { tL } from "@/lib/languages";
import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function AuditModule({ communityId, lang }: any) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);

      // 🎯 CONSULTA LIMPIA: Apuntando a la tabla real de tus capturas
      let query = supabase
        .from("security_honeypot")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);

      // ⚠️ IMPORTANTE: Solo filtramos si la columna existe en tu DB.
      // Si en tus capturas no aparece community_id, comenta estas líneas:
      /*
      if (communityId && communityId !== "null") {
        query = query.eq("community_id", communityId);
      }
      */

      const { data, error } = await query;

      if (error) {
        console.error(">>> FALLO EN EL NÚCLEO:", error.message);
      } else {
        // Mapeo dinámico usando los campos reales: threat_level, attempted_path, etc.
        const mappedLogs = (data || []).map((item: any) => ({
          id: item.id,
          created_at: item.created_at,
          level: item.threat_level || "INFO", // Usamos tu columna threat_level
          description: `ACCESO DETECTADO: ${item.attempted_path}`,
          ip: item.attacker_ip,
          type: item.attacker_metadata?.type || "INTRUSIÓN",
        }));
        setLogs(mappedLogs);
      }
      setLoading(false);
    };

    fetchLogs();
  }, [communityId]);

  return (
    <div className="bg-black/50 backdrop-blur-xl p-10 rounded-[60px] border border-red-500/10 shadow-2xl">
      <header className="flex justify-between items-center mb-10 border-b border-red-500/10 pb-6">
        <div>
          <h2 className="text-2xl font-[1000] uppercase italic tracking-tighter text-red-500">
            CONTROL_SENTINEL V2.0
          </h2>
          <p className="text-[8px] text-gray-600 font-black uppercase tracking-[0.4em] mt-1">
            {tL(lang, "Monitoreo de la Colmena Activo", "Hive Monitoring Active")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 bg-red-600 rounded-full animate-ping" />
        </div>
      </header>

      <div className="space-y-3 font-mono">
        {loading ? (
          <p className="text-[10px] text-gray-700 animate-pulse uppercase">
            Sincronizando...
          </p>
        ) : logs.length === 0 ? (
          <p className="text-[10px] text-gray-700 italic uppercase tracking-widest text-center py-10">
            Perímetro Limpio. No hay anomalías registradas.
          </p>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col gap-1 p-4 border border-white/5 bg-white/[0.02] rounded-2xl hover:bg-red-500/5 transition-all group"
            >
              <div className="flex justify-between items-center">
                <span className="text-red-500/40 text-[9px]">
                  [{new Date(log.created_at).toLocaleString()}]
                </span>
                <span
                  className={`text-[8px] px-2 py-0.5 rounded border ${log.level === "CRITICAL" ? "border-red-500 text-red-500" : "border-gray-700 text-gray-500"} font-black italic`}
                >
                  {log.level}
                </span>
              </div>
              <p className="text-[10px] text-gray-300 font-bold uppercase">
                <span className="text-red-500 mr-2">»</span> {log.description}
              </p>
              <p className="text-[9px] text-gray-500 font-mono">
                ORIGEN_IP: <span className="text-gray-300">{log.ip}</span> |
                TIPO: {log.type}
              </p>
            </div>
          ))
        )}
      </div>

      <footer className="mt-8 pt-6 border-t border-white/5 flex justify-center">
        <button className="text-[8px] font-black text-gray-600 hover:text-red-500 uppercase tracking-[0.3em] transition-all">
          [ EXPORTAR_DATOS_BÚNKER ]
        </button>
      </footer>
    </div>
  );
}
