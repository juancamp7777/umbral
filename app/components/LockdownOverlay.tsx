"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function LockdownOverlay() {
  const [isLocked, setIsLocked] = useState(false);
  const [reason, setReason] = useState("");

  useEffect(() => {
    const initLockdown = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const currentUserId = session?.user?.id;
      if (!currentUserId) return;

      // 1. Verificar si hay una sentencia ACTIVA y aún VIGENTE
      const { data: logs } = await supabase
        .from("system_logs")
        .select("*")
        .eq("event_type", "NODE_LOCKDOWN")
        .filter("payload->>user_id", "eq", currentUserId)
        .order("created_at", { ascending: false })
        .limit(1);

      if (logs && logs.length > 0) {
        const lastLock = logs[0];
        const lockTime = new Date(lastLock.created_at).getTime();
        const durationMs = (lastLock.payload.duration_minutes || 5) * 60000;
        const remainingTime = lockTime + durationMs - Date.now();

        // 🛡️ Solo bloqueamos si el tiempo de castigo no ha expirado
        if (remainingTime > 0) {
          setIsLocked(true);
          setReason(lastLock.payload.reason);

          // Auto-liberación cuando expire el tiempo
          setTimeout(() => setIsLocked(false), remainingTime);
        }
      }

      // 2. Suscripción en tiempo real (Igual que antes, pero con auto-liberación)
      const channel = supabase
        .channel("lockdown_realtime")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "system_logs" },
          (payload: any) => {
            const newEvent = payload.new;
            if (
              newEvent.event_type === "NODE_LOCKDOWN" &&
              newEvent.payload.user_id === currentUserId
            ) {
              setIsLocked(true);
              setReason(newEvent.payload.reason);

              const durationMs =
                (newEvent.payload.duration_minutes || 5) * 60000;
              setTimeout(() => setIsLocked(false), durationMs);
            }
          },
        )
        .subscribe();

      return channel;
    };

    const setup = initLockdown();
    return () => {
      setup.then((c) => c && supabase.removeChannel(c));
    };
  }, []);

  if (!isLocked) return null;

  return (
    <div className="fixed inset-0 z-[10000] bg-black flex flex-col items-center justify-center p-6 text-center select-none backdrop-blur-3xl">
      <div className="max-w-md border border-red-900 bg-red-950/20 p-12 rounded-lg shadow-[0_0_100px_rgba(153,27,27,0.3)] animate-pulse">
        <h1 className="text-red-600 font-[1000] text-5xl tracking-tighter mb-6 uppercase">
          Acceso Denegado
        </h1>
        <div className="h-[1px] w-full bg-red-600/50 mb-8"></div>

        <div className="space-y-4 mb-10">
          <p className="text-white font-mono text-xs tracking-[0.2em] uppercase">
            Sentencia: {reason}
          </p>
          <p className="text-red-500 font-mono text-[10px] tracking-widest animate-bounce">
            ESTADO DEL NODO: EN RE-SINCRONIZACIÓN
          </p>
        </div>

        <div className="text-[9px] text-white/30 font-black tracking-[0.6em] uppercase italic">
          // Bloqueo de Seguridad Nivel 4 //
        </div>
      </div>
    </div>
  );
}
