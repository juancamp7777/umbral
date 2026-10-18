"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { ShieldCheck, Zap, CreditCard, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

interface NegotiationProps {
  productId: string;
  productPrice: number;
  productName: string;
  communityId: string;
  lang: string;
  onStandardPayment: () => void; // ⚡ NUEVO CABLE FIAT
  onEnergyPayment: () => void;
  userEnergy: number; // ⚡ CABLE DE AUTORIDAD REAL
}

export default function NegotiationTerminal({
  productId,
  productPrice,
  productName,
  communityId,
  lang,
  onStandardPayment, // ⬅️ Recíbelo aquí
  onEnergyPayment,
  userEnergy, // ⚡ RECIBIMOS LOS 5000 AQUÍ
}: NegotiationProps) {
  const { user } = useAuth();
  const router = useRouter();

  const [isNegotiating, setIsNegotiating] = useState(false);
  const [negotiatedData, setNegotiatedData] = useState<any>(null);
  const [energyToBurn, setEnergyToBurn] = useState(0);

  // ⚡ NUEVA LÓGICA DE AUTORIDAD (UNIFICADA)
  // ⚡ CABLEADO DIRECTO: Si el prop cambia, la terminal se actualiza al instante
  const currentEnergy = userEnergy;

  // 2. Ejecutar Protocolo de Negociación con el Backend
  // 2. Ejecutar Protocolo de Negociación con el Backend (Versión Evolucionada)
  const startNegotiation = async (useEnergy: boolean) => {
    setIsNegotiating(true);
    try {
      // 🔑 Obtener el token de sesión del usuario
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        alert(
          lang === "es"
            ? "Sesión expirada. Vuelve a iniciar sesión."
            : "Session expired. Please log in again."
        );
        setIsNegotiating(false);
        return;
      }

      const response = await fetch("/api/negotiate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          userId: user?.id,
          productId: productId,
          energyToBurn: useEnergy ? energyToBurn : 0, // ⚡ CABLE DE ENERGÍA DINÁMICA
          communityId: communityId,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setNegotiatedData(data.summary);
      } else {
        alert(
          lang === "es"
            ? "Fallo en la sincronía del búnker"
            : "Bunker sync failure",
        );
      }
    } catch (error) {
      console.error("Fallo en negociación:", error);
    } finally {
      setIsNegotiating(false);
    }
  };

  const handlePaymentRedirect = () => {
    if (!negotiatedData) return;
    // Redirigimos a tu página de membresía con el precio YA NEGOCIADO
    router.push(
      `/membership?type=PRODUCT&id=${productId}&price=${negotiatedData.total}&commId=${communityId}`,
    );
  };

  return (
    <div className="bg-[#0a0a0a] border border-blue-500/20 p-8 rounded-[30px] shadow-2xl max-w-lg w-full">
      <header className="flex items-center gap-3 mb-6 border-b border-white/5 pb-4">
        <div className="p-2 bg-blue-500/10 rounded-lg">
          <ShieldCheck className="w-5 h-5 text-blue-500" />
        </div>
        <div>
          <h3 className="text-sm font-black uppercase italic text-white tracking-widest">
            {lang === "es" ? "Terminal de Negociación" : "Negotiation Terminal"}
          </h3>
          <p className="text-[10px] text-gray-500 font-mono">
            BUNKER_BRAIN_V3 // LIQUID_PROTOCOL
          </p>
        </div>
      </header>

      {/* DETALLES DEL PRODUCTO */}
      <div className="mb-8">
        <div className="flex justify-between text-[10px] uppercase font-black text-gray-400 mb-1">
          <span>{lang === "es" ? "Producto" : "Product"}</span>
          <span>{lang === "es" ? "Precio Base" : "Base Price"}</span>
        </div>
        <div className="flex justify-between items-end">
          <h2 className="text-xl font-black italic text-white uppercase">
            {productName}
          </h2>
          <span className="text-2xl font-black text-blue-500">
            ${productPrice}
          </span>
        </div>
      </div>

      {!negotiatedData ? (
        <div className="space-y-6 mt-4 animate-in fade-in duration-700">
          {/* 🤖 CAJA DE DIÁLOGO DE LA IA */}
          <div className="bg-blue-500/5 border border-blue-500/20 p-4 rounded-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-blue-500 animate-pulse" />
            <p className="text-[8px] text-blue-400 font-black uppercase mb-2 tracking-[0.3em] italic">
              {">"} {lang === "es" ? "PROTOCOLO_VOZ_V3:" : "VOICE_PROTOCOL_V3:"}
            </p>
            <p className="text-[11px] text-white font-mono leading-relaxed italic">
              {currentEnergy > 0
                ? lang === "es"
                  ? `Firma detectada. Tienes ${currentEnergy}⚡. ¿Cuánta energía estás dispuesto a quemar para reducir la carga fiat?`
                  : `Signature detected. You have ${currentEnergy}⚡. How much energy are you willing to burn to reduce the fiat load?`
                : lang === "es"
                  ? "No detecto reservas de energía. El precio estándar es la única ruta de acceso."
                  : "No energy reserves detected. Standard price is the only access route."}
            </p>
          </div>

          {/* 🎚️ SLIDER DE NEGOCIACIÓN */}
          {currentEnergy >= 100 && (
            <div className="px-2">
              <div className="flex justify-between text-[10px] font-black uppercase mb-3 italic">
                <span className="text-gray-500">
                  {lang === "es" ? "Sacrificio de Energía" : "Energy Sacrifice"}
                </span>
                <span className="text-blue-500">{energyToBurn} ⚡</span>
              </div>
              <input
                type="range"
                min="0"
                max={Math.min(currentEnergy, productPrice * 100 * 0.7)} // Máximo 70% de descuento
                step="100"
                value={energyToBurn}
                onChange={(e) => setEnergyToBurn(parseInt(e.target.value))}
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400 transition-all"
              />
              <p className="text-[7px] text-gray-600 uppercase mt-2 text-center tracking-widest">
                {lang === "es"
                  ? "Desliza para ajustar la oferta al búnker"
                  : "Slide to adjust your offer to the bunker"}
              </p>
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={() => startNegotiation(energyToBurn > 0)} // Si movió el slider, negocia con energía
              disabled={
                isNegotiating || (energyToBurn === 0 && currentEnergy >= 100)
              }
              className="w-full py-4 bg-white text-black rounded-2xl font-[1000] text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-3 hover:bg-blue-600 hover:text-white transition-all disabled:opacity-20 shadow-xl italic"
            >
              {isNegotiating ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Zap className="w-4 h-4" />
              )}
              {lang === "es" ? "PROPONER TRATO" : "PROPOSE DEAL"}
            </button>

            <button
              onClick={onStandardPayment}
              className="w-full py-4 bg-black border border-white/10 rounded-2xl text-[9px] font-black uppercase tracking-[0.4em] text-gray-500 hover:bg-white hover:text-black transition-all italic"
            >
              {lang === "es" ? "PAGAR SIN REGATEAR" : "PAY WITHOUT HAGGLING"}
            </button>
          </div>
        </div>
      ) : (
        <div className="animate-in fade-in zoom-in duration-500">
          {/* RESUMEN DE NEGOCIACIÓN */}
          <div className="bg-blue-600/5 border border-blue-500/30 rounded-2xl p-6 space-y-3 mb-6">
            <div className="flex justify-between text-xs">
              <span className="text-gray-400 italic">
                {lang === "es" ? "Precio Negociado:" : "Negotiated Price:"}
              </span>
              <span className="text-white font-bold">
                ${negotiatedData.negotiatedPrice}
              </span>
            </div>

            {negotiatedData.energyBurned > 0 && (
              <div className="flex justify-between text-xs border-t border-white/5 pt-2">
                <span className="text-emerald-400 font-black italic">
                  {lang === "es" ? "ENERGÍA QUEMADA:" : "ENERGY BURNED:"}
                </span>
                <span className="text-emerald-400">
                  -{negotiatedData.energyBurned}⚡
                </span>
              </div>
            )}
            <div className="flex justify-between items-center border-t border-white/10 pt-4 mt-2">
              <span className="font-black text-white italic text-sm">
                {lang === "es" ? "TOTAL A PAGAR:" : "TOTAL DUE:"}
              </span>
              <span className="text-3xl font-[1000] text-white">
                ${negotiatedData.total}
              </span>
            </div>
          </div>

          <button
            onClick={handlePaymentRedirect}
            className="w-full py-5 bg-blue-600 text-white rounded-2xl font-[1000] text-sm uppercase tracking-[0.3em] shadow-[0_0_30px_rgba(147,51,234,0.4)] hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3"
          >
            <CreditCard className="w-5 h-5" />
            {lang === "es" ? "AUTORIZAR PAGO" : "AUTHORIZE PAYMENT"}
          </button>
        </div>
      )}
    </div>
  );
}
