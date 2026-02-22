"use client";

import Script from "next/script";
import { useEffect, useState, Suspense, useRef } from "react";
import { useLang } from "../context/LanguageContext";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

declare global {
  interface Window {
    paypal: any;
  }
}

function MembershipContent() {
  const { t } = useLang();
  const searchParams = useSearchParams();
  const router = useRouter();
  const buttonRendered = useRef(false); // Evita que el botón se duplique y se bloquee

  // Limpiamos el precio: si viene "$29.00", lo convertimos en "29.00"
  const rawPrice = searchParams.get("price") || "29.00";
  const price = rawPrice.replace(/[^0-9.]/g, "");
  const communityId = searchParams.get("commId");

  const initPaypal = () => {
    // Si PayPal no está cargado, no hay ID de comunidad o ya se renderizó el botón, salimos.
    if (!window.paypal || !communityId || buttonRendered.current) return;

    // Marcamos como renderizado inmediatamente
    buttonRendered.current = true;

    window.paypal
      .Buttons({
        style: {
          layout: "vertical",
          color: "blue",
          shape: "rect",
          label: "pay",
        },
        async createOrder() {
          try {
            const res = await fetch("/api/paypal/create-order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                amount: price,
                communityId: communityId,
              }),
            });
            const order = await res.json();
            return order.id;
          } catch (err) {
            console.error("Error creando orden:", err);
          }
        },
        async onApprove(data: any, actions: any) {
          await actions.order.capture();

          const { data: userData } = await supabase.auth.getUser();

          const { error } = await supabase.from("purchases").insert({
            community_id: communityId,
            user_id: userData.user?.id,
            status: "active",
            price: parseFloat(price),
            paypal_order_id: data.orderID,
          });

          if (!error) {
            router.push("/payment-success");
          }
        },
        onError: (err: any) => {
          console.error("PayPal Error:", err);
          buttonRendered.current = false; // Permitir reintento si falla
        },
      })
      .render("#paypal-button-container");
  };

  useEffect(() => {
    // Intentar inicializar si el script ya cargó
    if (window.paypal) {
      initPaypal();
    }
  }, [communityId]);

  return (
    <>
      <section className="max-w-4xl mx-auto text-center mb-16">
        <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter mb-6">
          {t.membershipTitle}
        </h1>
        <p className="text-gray-500 text-sm uppercase tracking-[0.4em] font-bold italic">
          Sincronizando acceso al umbral seleccionado
        </p>
      </section>

      <section className="max-w-md mx-auto relative">
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-blue-900 rounded-[40px] blur opacity-30"></div>
        <div className="relative bg-[#0a0a0a] border border-white/10 p-10 rounded-[40px] shadow-2xl backdrop-blur-3xl">
          <div className="text-center mb-10">
            <h2 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.5em] mb-4">
              Plan de Acceso
            </h2>
            <p className="text-6xl font-black italic tracking-tighter">
              ${price}{" "}
              <span className="text-sm not-italic opacity-30">USD</span>
            </p>
          </div>

          <ul className="space-y-4 mb-12">
            {[t.benefit1, t.benefit2, t.benefit3, t.benefit4].map(
              (benefit, i) => (
                <li
                  key={i}
                  className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-gray-400"
                >
                  <span className="text-blue-500 text-lg">✦</span> {benefit}
                </li>
              ),
            )}
          </ul>

          <div className="bg-white/5 p-2 rounded-3xl border border-white/5">
            <Script
              src={`https://www.paypal.com/sdk/js?client-id=${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}&currency=USD`}
              onLoad={initPaypal} // Se ejecuta en cuanto el script termina de cargar
            />
            <div id="paypal-button-container" className="min-h-[150px]" />
          </div>
        </div>
      </section>
    </>
  );
}

export default function MembershipPage() {
  return (
    <main className="min-h-screen bg-[#050505] text-white pt-32 pb-20 px-6">
      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center py-40">
            <span className="text-[10px] font-black tracking-[1em] uppercase animate-pulse text-blue-500">
              Cargando Umbral...
            </span>
          </div>
        }
      >
        <MembershipContent />
      </Suspense>
    </main>
  );
}
