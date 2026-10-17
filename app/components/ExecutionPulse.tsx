"use client";

import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function ExecutionPulse() {
  const keystrokeBuffer = useRef<number[]>([]);
  const lastLogTime = useRef<number>(0);

  useEffect(() => {
    // Definimos la función fuera para que el eventListener sea limpio
    const trackCadence = async (e: KeyboardEvent) => {
      // 1. Captura inmediata del tiempo (Vital para el Jitter)
      const now = Date.now();
      keystrokeBuffer.current.push(now);

      // 2. Análisis de ráfaga (Burst Analysis)
      if (keystrokeBuffer.current.length > 10) {
        const deltas = [];
        for (let i = 1; i < 10; i++) {
          deltas.push(
            keystrokeBuffer.current[i] - keystrokeBuffer.current[i - 1],
          );
        }

        const jitter = Math.max(...deltas) - Math.min(...deltas);

        // 3. Protocolo de Latigazo (Si jitter > 500ms y pasaron 30s)
        if (jitter > 500 && now - lastLogTime.current > 30000) {
          lastLogTime.current = now;

          // Solo pedimos la sesión cuando detectamos la falla (Ahorro de recursos)
          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (session?.user) {
            console.warn("⚠️ BUNKER_BRAIN: CADENCIA ERRÁTICA DETECTADA.");

            await supabase.from("system_logs").insert({
              event_type: "EXECUTION_DRIFT",
              payload: {
                user_id: session.user.id,
                jitter_ms: jitter,
                message: "Fuga de capital: El Operador está perdiendo el foco.",
              },
            });
          }
        }
        // Mantener el buffer en 10 para análisis continuo
        keystrokeBuffer.current.shift();
      }
    };

    window.addEventListener("keydown", trackCadence);
    return () => window.removeEventListener("keydown", trackCadence);
  }, []);

  return null;
}
