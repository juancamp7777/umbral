"use client";

import { translations } from "../lib/languages";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { initializePaddle, Paddle } from "@paddle/paddle-js";
interface PaymentGatewayProps {
  price: number;
  energyCost: number; // <--- INTEGRADO
  userEnergy: number; // <--- INTEGRADO
  resourceName: string;
  activeResource?: any; // <--- AGREGA ESTA LÍNEA
  onPay: () => void;
  onPayWithEnergy: () => void; // <--- INTEGRADO
  onClose?: () => void;
}

export default function PaymentGateway({
  price,
  energyCost,
  userEnergy,
  resourceName,
  activeResource, // <--- DEBES AGREGAR ESTA LÍNEA AQUÍ
  onPay,
  onPayWithEnergy,
  onClose,
}: PaymentGatewayProps) {
  const [lang, setLang] = useState<"es" | "en">("es");
  const t = translations[lang];

  // 🚀 BLOQUE PADDLE CORREGIDO:
  const [paddle, setPaddle] = useState<any>();

  useEffect(() => {
    initializePaddle({
      token: process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN!,
      environment: "production",
    }).then((p: any) => {
      if (p) setPaddle(p);
    });
  }, []);

  const [userId, setUserId] = useState<string | null>(null);
  const [hasTaxBreak, setHasTaxBreak] = useState(false);

  useEffect(() => {
    const checkTaxStatus = async () => {
      // Necesitamos saber quién es el dueño de la comunidad del recurso actual
      // para ver si ESE creador tiene el beneficio.
      if (!activeResource?.community_id) return;

      const { data: ownerData } = await supabase
        .from("communities")
        .select("owner_id")
        .eq("id", activeResource.community_id)
        .single();

      if (ownerData) {
        const { data: feature } = await supabase
          .from("bunker_features")
          .select("id")
          .eq("creator_id", ownerData.owner_id)
          .eq("feature_name", "tax_break")
          .maybeSingle();

        if (feature) setHasTaxBreak(true);
      }
    };
    checkTaxStatus();
  }, [activeResource]);
  useEffect(() => {
    const getUserId = async () => {
      // Ahora usará el 'supabase' que ya importaste correctamente arriba
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) setUserId(user.id);
    };
    getUserId();
  }, []); // <--- Déjalo vacío así []

  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);
  }, []);

  const canAffordWithEnergy = userEnergy >= energyCost && energyCost > 0;

  // En PaymentGateway.tsx
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 backdrop-blur-3xl p-6 animate-in fade-in duration-700">
      {/* --- EL AURA DE HUMO (MORPHING SMOKE) --- */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-600/20 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute top-[40%] left-[45%] w-[300px] h-[300px] bg-emerald-500/10 blur-[100px] rounded-full animate-bounce duration-[8000ms]" />
      </div>

      <div className="relative max-w-sm w-full bg-[#050505] border border-white/5 p-10 rounded-[50px] shadow-[0_0_80px_rgba(147,51,234,0.1)] text-center space-y-6 overflow-hidden">
        {/* BOTÓN CERRAR */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-6 right-8 text-gray-600 hover:text-purple-400 transition-colors text-[9px] font-black uppercase tracking-[0.3em]"
          >
            {lang === "es" ? "Cerrar" : "Close"}
          </button>
        )}

        {/* ICONO DE NODO ENERGÉTICO */}
        <div className="relative inline-flex h-20 w-20 rounded-[30px] bg-gradient-to-br from-purple-900 to-black items-center justify-center border border-emerald-500/20 shadow-[0_0_40px_rgba(16,185,129,0.1)] mb-2 group">
          <span className="text-4xl group-hover:scale-110 transition-transform duration-700 drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]">
            ⚡
          </span>
          <div className="absolute inset-0 rounded-[30px] border border-emerald-500/20 animate-ping opacity-10" />
        </div>

        <div className="space-y-2">
          <h2 className="text-4xl font-black uppercase italic tracking-tighter bg-gradient-to-b from-white to-purple-500 bg-clip-text text-transparent leading-none">
            {t.lockTitle}
          </h2>
          <div className="inline-block px-4 py-1 border border-purple-500/30 rounded-full bg-purple-500/5">
            <p className="text-[8px] font-black uppercase tracking-[0.5em] text-emerald-400">
              {resourceName}
            </p>
          </div>
        </div>

        {/* --- OPCIÓN A: CAPITAL (TRI-PASARELA: PADDLE + PAYPAL + HELIO) --- */}
        <div className="bg-white/5 border border-white/5 p-6 rounded-[35px] shadow-2xl relative group overflow-hidden transition-all hover:border-emerald-500/20">
          <div className="absolute inset-0 bg-purple-600/5 opacity-0 group-hover:opacity-100 transition-opacity" />

          <div className="text-4xl font-black italic text-white tracking-tighter mb-5">
            <span className="text-lg text-emerald-500 mr-2">$</span>
            {price}
            <span className="text-[9px] text-gray-600 not-italic ml-2 tracking-[0.2em]">
              USD
            </span>
          </div>

          <div className="space-y-3 relative z-10">
            {/* 💳 BOTÓN 1: PADDLE (SISTEMA DE PRECIO VARIABLE INFINITO) */}
            <button
              onClick={async () => {
                // 🛰️ BUSQUEDA DE INSTANCIA EN TODO EL ESPECTRO
                const paddleInstance = paddle || (window as any).Paddle;

                if (paddleInstance) {
                  console.log(`🚀 DISPARANDO PROTOCOLO DE PAGO: $${price}`);

                  paddleInstance.Checkout.open({
                    settings: {
                      displayMode: "overlay",
                      theme: "dark",
                      locale: lang,
                    },
                    items: [
                      {
                        price: {
                          name: resourceName,
                          description: "Acceso vía Red Umbral",
                          unitPrice: {
                            currencyCode: "USD",
                            amount: (price * 100).toString(),
                          },
                          quantity: 1,
                        },
                      },
                    ],
                    customData: {
                      // 🛰️ Enviamos el ID del recurso (PDF/Video) | ID del Usuario
                      // Tu Webhook de Paddle ya sabe buscar en community_products, community_resources y community_events
                      custom_id: `${activeResource?.id}|${userId}`,
                    },
                  });
                } else {
                  console.error(
                    "❌ ERROR CRÍTICO: PADDLE NO INICIALIZADO. REVISANDO LAYOUT...",
                  );
                  // Si falla, intentamos una recarga rápida del proyector
                  window.location.reload();
                }
              }}
              className="w-full bg-white text-black py-4 rounded-[18px] font-[1000] uppercase text-[9px] tracking-[0.3em] transition-all hover:bg-blue-600 hover:text-white flex items-center justify-center gap-2 shadow-[0_10px_30px_rgba(255,255,255,0.1)]"
            >
              <span className="text-sm"></span>{" "}
              {lang === "es"
                ? `Pagar $${price} con Tarjeta`
                : `Pay $${price} with Card`}
            </button>

            {/* 🔵 BOTÓN 2: PAYPAL */}
            <button
              onClick={() => {
                console.log("⚡ INICIANDO PAYPAL");
                onPay();
              }}
              className="w-full bg-blue-600/10 border border-blue-500/30 text-blue-400 py-3.5 rounded-[18px] font-black uppercase text-[9px] tracking-[0.3em] transition-all hover:bg-blue-600 hover:text-white"
            >
              {lang === "es" ? "Pagar con PayPal" : "Pay with PayPal"}
            </button>

            {/* 🦊 BOTÓN 3: METAMASK (HELIO) */}
            <button
              onClick={() => {
                const helioBase =
                  activeResource?.community_id === "founding"
                    ? "https://moonpay.hel.io/pay/69aa00e9e59cffc58e29dd27"
                    : activeResource?.helio_link ||
                      "https://hel.io/pay/default";
                window.open(
                  `${helioBase}?customer_id=${userId}&product_id=${activeResource?.id}`,
                  "_blank",
                );
              }}
              className="w-full bg-orange-600/10 border border-orange-500/20 text-orange-500 py-3.5 rounded-[18px] font-black uppercase text-[9px] tracking-[0.3em] transition-all hover:bg-orange-600 hover:text-white flex items-center justify-center gap-2"
            >
              <span className="text-sm">🦊</span> MetaMask / Crypto
            </button>
          </div>

          {/* ⚡ AVISO DE BENEFICIO FISCAL */}
          {hasTaxBreak && (
            <div className="mt-4 animate-in fade-in slide-in-from-top-1 duration-700">
              <p className="text-[7px] font-black text-emerald-400 uppercase tracking-[0.3em] bg-emerald-500/10 py-1.5 rounded-full border border-emerald-500/20 italic text-center">
                ✦ High Efficiency Node: Fee -2% ✦
              </p>
            </div>
          )}
        </div>

        {/* --- OPCIÓN B: ENERGÍA (DISEÑO PURPURA) --- */}
        <div className="bg-purple-900/10 border border-purple-500/10 p-6 rounded-[35px] relative group overflow-hidden transition-all hover:border-purple-500/40">
          <div className="text-4xl font-black italic text-purple-400 tracking-tighter mb-3">
            {energyCost}
            <span className="text-xl ml-1 text-purple-500">⚡</span>
          </div>

          {canAffordWithEnergy ? (
            <button
              onClick={onPayWithEnergy}
              className="w-full bg-purple-600 hover:bg-white hover:text-black text-white py-4 rounded-[20px] font-black uppercase text-[10px] tracking-[0.4em] transition-all duration-500 shadow-[0_10px_20px_rgba(168,85,247,0.2)] active:scale-95"
            >
              {lang === "es" ? "USAR ENERGÍA" : "USE ENERGY"}
            </button>
          ) : (
            <div className="text-[8px] font-black text-red-500/60 uppercase tracking-[0.3em] leading-relaxed italic">
              {lang === "es"
                ? `FRECUENCIA INSUFICIENTE (TIENES ${userEnergy}⚡)`
                : `INSUFFICIENT FREQUENCY (YOU HAVE ${userEnergy}⚡)`}
            </div>
          )}
        </div>

        <p className="text-[8px] font-black text-gray-800 uppercase tracking-[0.4em] leading-relaxed pt-2 border-t border-white/5">
          {t.lockFooter}
        </p>
      </div>
    </div>
  );
}
