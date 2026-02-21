"use client";

import Script from "next/script";
import { useEffect, useState, Suspense } from "react";
import { useLang } from "../context/LanguageContext";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

declare global {
  interface Window {
    paypal: any;
  }
}

// 1. CREAMOS UN SUB-COMPONENTE CON LA LÓGICA
function MembershipContent() {
  const { t } = useLang();
  const searchParams = useSearchParams();
  const router = useRouter();

  const price = searchParams.get("price") || "29.00";
  const communityId = searchParams.get("commId");

  useEffect(() => {
    const interval = setInterval(() => {
      if (!window.paypal || !communityId) return;

      clearInterval(interval);

      window.paypal
        .Buttons({
          style: {
            layout: "vertical",
            color: "blue",
            shape: "rect",
            label: "pay",
          },
          async createOrder() {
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
          },
          async onApprove(data: any, actions: any) {
            await actions.order.capture();

            const { error } = await supabase.from("purchases").insert({
              community_id: communityId,
              user_id: (await supabase.auth.getUser()).data.user?.id,
              status: "active",
              price: parseFloat(price),
              paypal_order_id: data.orderID,
            });

            if (!error) {
              router.push("/payment-success");
            }
          },
        })
        .render("#paypal-button-container");
    }, 500);

    return () => clearInterval(interval);
  }, [price, communityId, router]);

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
              strategy="afterInteractive"
            />
            <div id="paypal-button-container" className="min-h-[150px]" />
          </div>
        </div>
      </section>
    </>
  );
}

// 2. EL COMPONENTE PRINCIPAL ENVUELVE TODO EN SUSPENSE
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
