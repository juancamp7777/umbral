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
  const buttonRendered = useRef(false);

  const rawPrice = searchParams.get("price") || "29.00";
  const price = rawPrice.replace(/[^0-9.]/g, "");
  const communityId = searchParams.get("commId");

  const initPaypal = () => {
    if (!window.paypal || !communityId || buttonRendered.current) return;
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
            const {
              data: { user },
            } = await supabase.auth.getUser(); // Necesitamos el userId para la API

            const res = await fetch("/api/paypal/create-order", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                price: price, // Cambiamos 'amount' por 'price'
                productId: communityId, // Cambiamos 'communityId' por 'productId'
                userId: user?.id, // Enviamos el userId que la API pide
              }),
            });

            const data = await res.json();

            // IMPORTANTE: Tu API devuelve 'approvalUrl', pero los botones estándar
            // de PayPal esperan que devuelvas el ID de la orden.
            // Si tu API devuelve el objeto de orden de PayPal, usa data.id
            return data.id || data.approvalUrl.split("token=")[1];
          } catch (err) {
            console.error("Error creando orden:", err);
          }
        },
        async onApprove(data: any, actions: any) {
          try {
            await actions.order.capture();
            const {
              data: { user },
            } = await supabase.auth.getUser();

            if (!user) throw new Error("No se encontró usuario");

            const { error } = await supabase.from("purchases").insert({
              community_id: communityId,
              user_id: user.id,
              status: "active",
              price: parseFloat(price),
              paypal_order_id: data.orderID,
            });

            if (error) console.error("Error BD:", error);

            // Redirección con el slug para volver al umbral
            const slug = searchParams.get("slug") || "";
            router.push(`/payment-success?slug=${slug}`);
          } catch (err) {
            console.error("Error en aprobación:", err);
            alert("Error al procesar el acceso.");
          }
        },
      })
      .render("#paypal-button-container");
  };

  useEffect(() => {
    if (window.paypal) initPaypal();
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
              onLoad={initPaypal}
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
          <div className="py-40 text-center animate-pulse">
            Cargando Umbral...
          </div>
        }
      >
        <MembershipContent />
      </Suspense>
    </main>
  );
}
