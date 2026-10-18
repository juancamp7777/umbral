"use client";
import { tL } from "@/lib/languages";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

interface AscensionTickerProps {
  lang: string;
}

export default function AscensionTicker({ lang }: AscensionTickerProps) {
  const [realtimeEvent, setRealtimeEvent] = useState<string | null>(null);
  const [isWarning, setIsWarning] = useState(false); // <--- Control de Alerta

  const defaultEvents = [
    {
      es: "PROTOCOLO DE SINCRONÍA: NIVEL DE RED 1.8.4",
      en: "SYNCHRONY PROTOCOL: NETWORK LEVEL 1.8.4",
    },
    {
      es: "ALERTA: CAPITAL NO RECLAMADO EXCEDE $1,500",
      en: "ALERT: UNCLAIMED CAPITAL EXCEEDS $1,500",
    },
    {
      es: "SISTEMA: 7 ROTACIONES DE GRACIA ACTIVADAS",
      en: "SYSTEM: 7 GRACE ROTATIONS ACTIVATED",
    },
  ];

  useEffect(() => {
    const channel = supabase
      .channel("system_changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "system_logs" },
        (payload) => {
          const newEvent = payload.new;
          let customMessage = "";
          const isDrift = newEvent.event_type === "EXECUTION_DRIFT";
          const isLockdown = newEvent.event_type === "NODE_LOCKDOWN";

          if (isDrift) {
            const { user_id, jitter_ms } = newEvent.payload;
            const shortId = user_id?.slice(0, 5);
            customMessage =
              lang === "es"
                ? `📉 NODO [${shortId}] PERDIENDO CAPITAL // JITTER: ${jitter_ms}ms // ESTADO: DISIPACIÓN`
                : `📉 NODE [${shortId}] LOSING CAPITAL // JITTER: ${jitter_ms}ms // STATUS: DRIFTING`;
          } else if (isLockdown) {
            const { user_id, reason } = newEvent.payload;
            const shortId = user_id?.slice(0, 5);
            customMessage =
              lang === "es"
                ? `🚨 ALERTA CRÍTICA: NODO [${shortId}] BLOQUEADO // MOTIVO: ${reason} // RE-SINCRO: 60MIN`
                : `🚨 CRITICAL ALERT: NODE [${shortId}] LOCKED // REASON: ${reason} // RE-SYNC: 60MIN`;
            setIsWarning(true); // <--- DISPARO DE ALERTA VISUAL
          } else {
            customMessage =
              lang === "es"
                ? `⚠️ SISTEMA: ${newEvent.event_type}`
                : `⚠️ SYSTEM: ${newEvent.event_type}`;
          }

          setRealtimeEvent(customMessage);
          setTimeout(
            () => {
              setRealtimeEvent(null);
              setIsWarning(false); // <--- RESET DE ESTÉTICA
            },
            isLockdown ? 30000 : 15000,
          );
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [lang]);

  return (
    <div
      className={`w-full overflow-hidden h-7 flex items-center border-b border-white/10 select-none pointer-events-none sticky top-0 z-[60] transition-colors duration-500 ${isWarning ? "bg-red-900 animate-pulse" : "bg-blue-600"}`}
    >
      <div className="flex whitespace-nowrap animate-ticker">
        {/* MANTENEMOS TUS 6 REPETICIONES PARA EL BUCLE INFINITO */}
        {[...Array(6)].map((_, groupIndex) => (
          <div key={groupIndex} className="flex items-center">
            {realtimeEvent && (
              <div className="flex items-center">
                <span className="text-white font-[1000] text-[9px] uppercase tracking-[0.3em] px-10 bg-black py-1">
                  {realtimeEvent}
                </span>
                <span className="text-white/30 font-black italic">//</span>
              </div>
            )}

            {defaultEvents.map((event, i) => (
              <div key={`${groupIndex}-${i}`} className="flex items-center">
                <span className="text-black font-[1000] text-[9px] uppercase tracking-[0.3em] px-10">
                  {tL(lang, event.es, event.en)}
                </span>
                <span className="text-white/30 font-black italic">//</span>
              </div>
            ))}
          </div>
        ))}
      </div>

      <style jsx>{`
        @keyframes ticker {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-33.33%);
          }
        }
        .animate-ticker {
          display: flex;
          animation: ticker 40s linear infinite;
        }
      `}</style>
    </div>
  );
}
