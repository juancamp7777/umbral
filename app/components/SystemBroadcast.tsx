"use client";
import { tL } from "@/lib/languages";
import { useState, useEffect } from "react";

export default function SystemBroadcast({
  onAccept,
  lang,
}: {
  onAccept: () => void;
  lang: string;
}) {
  const [text, setText] = useState("");
  const fullText =
    lang === "es"
      ? `[ ALERTA DE SISTEMA ] – TERMINAL DE ARBITRAJE ACTIVA...
  
Operadores, el flujo de poder ha cambiado. La energía pura ya no es un recurso centralizado. Hemos roto el monopolio. 

A partir de este momento, pueden adquirir suministros de energía ( ⚡ ) directamente de otros nodos de la red. Transacciones atómicas, soberanía total y liquidez inmediata.

Umbral OS garantiza la seguridad de cada byte. El mercado es de ustedes, pero la infraestructura es nuestra. 

El Protocolo Líquido ha comenzado.`
      : `[ SYSTEM ALERT ] – ARBITRAGE TERMINAL ACTIVE...
  
Operators, the power flow has shifted. Pure energy is no longer a centralized resource. We have broken the monopoly. 

From this moment on, you can acquire energy supplies ( ⚡ ) directly from other network nodes. Atomic transactions, total sovereignty, and immediate liquidity.

Umbral OS guarantees the security of every byte. The market is yours, but the infrastructure is ours. 

The Liquid Protocol has begun.`;

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      setText(fullText.slice(0, i));
      i++;
      if (i > fullText.length) clearInterval(interval);
    }, 15);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-black border-2 border-red-600/30 p-8 rounded-sm relative overflow-hidden shadow-[0_0_100px_rgba(220,38,38,0.15)]">
        {/* Líneas de escaneo de monitor viejo */}
        <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />

        <div className="relative z-10">
          <pre className="text-red-500 font-mono text-sm md:text-base whitespace-pre-wrap leading-relaxed mb-10">
            {text}
            <span className="animate-pulse"> _</span>
          </pre>

          <div className="flex justify-center">
            {/* TU BOTÓN BRUTAL */}
            <button
              onClick={onAccept}
              className="group relative px-10 py-5 bg-transparent border-2 border-red-600 overflow-hidden transition-all duration-300 hover:shadow-[0_0_50px_rgba(220,38,38,0.5)] active:scale-95"
            >
              <div className="absolute inset-0 w-full h-full bg-red-600/10 group-hover:bg-red-600/20 transition-colors" />
              <div className="absolute top-0 left-0 w-full h-[2px] bg-red-500 animate-[scan_2s_linear_infinite]" />

              <div className="relative flex items-center gap-3">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-600"></span>
                </span>
                <span className="text-red-500 font-black italic tracking-[0.4em] uppercase group-hover:text-white transition-colors">
                  {tL(lang, "EJECUTAR_ACCESO_V2", "EXECUTE_ACCESS_V2")}
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes scan {
          0% {
            top: 0;
          }
          100% {
            top: 100%;
          }
        }
      `}</style>
    </div>
  );
}
