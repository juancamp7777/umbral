"use client";
import { tL } from "@/lib/languages";
import { authJsonHeaders } from "@/lib/auth-fetch";

import { useEffect, Suspense, useRef, useCallback, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "../context/AuthContext";
import { toast, Toaster } from "sonner";
import { useLang } from "@/context/LanguageContext";
import CryptoPayButton from "@/components/CryptoPayButton";
import PesosPayButton from "@/components/PesosPayButton";
import { LEGACY_CRYPTO_LINKS_ENABLED } from "@/lib/config";

declare global {
  interface Window {
    paypal: any;
  }
}

function MembershipContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { lang } = useLang();

  const containerRef = useRef<HTMLDivElement>(null);
  const isMounted = useRef(true);
  const paypalButtons = useRef<any>(null);

  const [dbPlanId, setDbPlanId] = useState<string | null>(null);
  const [isDataReady, setIsDataReady] = useState(false);
  const [paddle, setPaddle] = useState<any>(null);
// ⚡ AGREGAR ESTA LÍNEA AQUÍ: Sensor de memoria para el correo
  const [creatorPaypalEmail, setCreatorPaypalEmail] = useState<string | null>(null);
  const type = searchParams.get("type");
  const communityId = searchParams.get("commId");
  const isProduct = type === "PRODUCT";
  const isFounding = type === "founding";
  const isExtraNode = type === "extra_node";
  const isP2P = type === "P2P_ENERGY";
  const isPredator = type === "predator";
  const isCredits = type === "credits"; // ⚡ Recarga de energía IA (producto IA_ENERGY)
  const isWhiteLabel = type === "whitelabel"; // 🏷️ White-label del creador (producto WHITELABEL)
  const isCommission = type === "commission"; // 💸 El creador paga su comisión a Umbral (COMMISSION)
  // Monto real de la comisión (el servidor lo vuelve a calcular al crear la orden).
  const [commissionPending, setCommissionPending] = useState<number | null>(null);

  const price = isCommission && commissionPending !== null
    ? commissionPending
    : parseFloat(searchParams.get("price") || "0");
  const orderId = searchParams.get("orderId") || searchParams.get("orderid");

  const isOneTimePayment = isProduct || isP2P || isFounding || isExtraNode || isPredator || isCredits || isWhiteLabel || isCommission;
  const intent = isOneTimePayment ? "capture" : "subscription";

  // 🏗️ Fundar una comunidad ahora es GRATIS (decisión de Juan): el pago de "founding" ya no existe.
  useEffect(() => {
    if (isFounding) router.replace("/creator/new-community");
  }, [isFounding, router]);

  useEffect(() => {
    const { initializePaddle } = require("@paddle/paddle-js");
    initializePaddle({
      token: process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN!,
      environment: "production",
    }).then((p: any) => {
      if (p) setPaddle(p);
    });
  }, []);

 // --- 🛠️ BLOQUE 1: SINCRONIZACIÓN DE PLANES Y CORREOS ---
  useEffect(() => {
    isMounted.current = true;
    const getPlan = async () => {
      if (isOneTimePayment) {
        // ⚡ MODIFICACIÓN CRÍTICA: Si es un pago único de un Producto, 
        // necesitamos buscar el correo del creador ANTES de liberar el seguro (isDataReady)
        // El destino de la plata lo decide el servidor con la base de datos (el correo del creador ya no se lee aquí)
        if (isCommission) {
          const { data } = await supabase.rpc("my_commission_status");
          setCommissionPending(Number(data?.pending || 0));
        }
        setIsDataReady(true);
        return;
      }
      
      if (!communityId) return;

      const { data } = await supabase
        .from("communities")
        .select("paypal_plan_id, price, title")
        .eq("id", communityId)
        .maybeSingle();

      if (data && isMounted.current) {

        if (!data.paypal_plan_id) {
          console.log("⚠️ Discordancia: Generando nuevo contrato en PayPal...");
          const syncRes = await fetch("/api/paypal/sync-community", {
            method: "POST",
            headers: await authJsonHeaders(),
            body: JSON.stringify({ communityId: communityId }),
          });
          const syncData = await syncRes.json();
          setDbPlanId(syncData.planId);
        } else {
          setDbPlanId(data.paypal_plan_id);
        }
        setIsDataReady(true);
      }
    };
    getPlan();
    return () => { isMounted.current = false; };
  }, [communityId, isOneTimePayment, price, isProduct]);

  // --- 🏗️ BLOQUE 2: CONSTRUCTOR DE PAYPAL ---
  const initPaypal = useCallback(async () => {
    if (!isMounted.current || !containerRef.current || !window.paypal) return;

    const planId = isFounding ? "P-2BR930629W6318011NF5YDGA" : dbPlanId || searchParams.get("planId");

    if (!isOneTimePayment && !planId) {
      if (containerRef.current) containerRef.current.innerHTML = "";
      return;
    }

    try {
      if (paypalButtons.current) await paypalButtons.current.close();
      if (containerRef.current) containerRef.current.innerHTML = "";

      paypalButtons.current = window.paypal.Buttons({
        style: { layout: "vertical", color: isFounding ? "gold" : "blue", shape: "rect" },

        ...(isOneTimePayment && {
          createOrder: async (data: any, actions: any) => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session?.access_token) {
              toast.error("SESIÓN EXPIRADA. REINGRESA.");
              return;
            }
            // El id sale de la sesión actual: los botones pueden haberse armado antes de cargar el usuario.
            const uid = session.user?.id || user?.id;

            // 1. Determinar el email receptor real (INSTANTÁNEO)
            let targetEmail = "juancampos77774444@gmail.com";
            
            // Si es un producto del Creador, usamos el estado ya cargado en memoria
            if (!isFounding && !isExtraNode && !isP2P && !isCredits && !isWhiteLabel && !isCommission && creatorPaypalEmail) {
              targetEmail = creatorPaypalEmail;
            }

            // 2. ADN del Pago
            const finalProductId = isPredator ? "PREDATOR" : isCredits ? "IA_ENERGY" : isWhiteLabel ? "WHITELABEL" : isCommission ? "COMMISSION" : isProduct ? searchParams.get("id") : communityId;
            const customId = isExtraNode
              ? `EXTRA_NODE|${searchParams.get("pending_id")}`
              : isP2P ? `${orderId}|${uid}`
              : isPredator ? `PREDATOR|${uid}`
              : isCredits ? `IA_ENERGY|${uid}`
              : isWhiteLabel ? `WHITELABEL|${searchParams.get("tenant") || uid}`
              : isCommission ? `COMMISSION|${uid}`
              : `${finalProductId}|${uid}`;

            try {
              const res = await fetch("/api/paypal/create-order", {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${session.access_token}` },
                body: JSON.stringify({
                  amount: price.toString(),
                  productId: finalProductId,
                  userId: uid,
                  creatorEmail: targetEmail, // <--- Enviamos el email directo desde memoria
                  custom_id: customId,
                  offer_id: isProduct ? searchParams.get("offer") : null, // 🤝 descuento negociado con energía
                })
              });
              const orderData = await res.json();
              if (!res.ok) throw new Error(orderData.error || "PAYPAL_REJECT");
              return orderData.id;
            } catch (err: any) {
              console.error("🔥 ERROR_DISPARO:", err.message);
              if (err.message === "CREADOR_CON_COMISION_PENDIENTE") {
                toast.error(
                  tL(
                    lang,
                    "Este creador tiene un pago pendiente con Umbral y por ahora no puede recibir pagos por PayPal. Inténtalo más tarde.",
                    "This creator has a pending payment with Umbral and can't receive PayPal payments right now. Please try again later.",
                  ),
                );
              } else if (err.message === "OFERTA_VENCIDA") {
                toast.error(tL(lang, "La oferta negociada ya no está vigente. Vuelve a negociar o paga el precio normal.", "The negotiated offer is no longer valid. Negotiate again or pay the regular price."));
              } else if (err.message === "SIN_COMISION_PENDIENTE") {
                toast.success(tL(lang, "No tienes comisión pendiente. ¡Estás al día!", "You have no pending commission. You're all set!"));
              } else {
                toast.error("Transacción abortada: Sincronía fallida.");
              }
              throw err;
            }
          }
        }),

        

        ...(!isOneTimePayment && {
          createSubscription: (data: any, actions: any) => {
            return actions.subscription.create({
              plan_id: planId,
              custom_id: `${communityId}|${user?.id}`,
            });
          }
        }),

        onApprove: async (data: any, actions: any) => {
          const toastId = toast.loading("Procesando fondos...");

          if (isOneTimePayment) {
            try {
              await actions.order.capture();
            } catch (err) {
              console.error("❌ ERROR CAPTURA:", err);
              toast.error("Rechazado por PayPal.", { id: toastId });
              return;
            }
          }

          if (isP2P) {
            toast.success(tL(lang, "Transacción P2P enviada a la red", "P2P Transaction sent"), { id: toastId });
            router.push(`/payment-success?type=P2P`);
            return;
          }

          if (isPredator) {
            // El grant de has_predator lo hace el WEBHOOK (server-side, seguro). Aquí solo redirigimos.
            toast.success(tL(lang, "¡Pago recibido! Activando MarketPredator…", "Payment received! Activating MarketPredator…"), { id: toastId });
            setTimeout(() => router.push("/predator"), 2500);
            return;
          }

          if (isCredits) {
            // El abono de créditos lo hace el WEBHOOK (IA_ENERGY, server-side). Aquí solo confirmamos.
            toast.success(tL(lang, "¡Pago recibido! Cargando tu energía…", "Payment received! Loading your energy…"), { id: toastId });
            setTimeout(() => router.push("/dashboard"), 2500);
            return;
          }

          if (isWhiteLabel) {
            // La activación del plan la hace el WEBHOOK (server-side). Aquí solo confirmamos.
            toast.success(tL(lang, "¡Pago recibido! Activando tu white-label…", "Payment received! Activating your white-label…"), { id: toastId });
            setTimeout(() => router.push("/white-label"), 2800);
            return;
          }

          if (isCommission) {
            // El servidor verifica con PayPal que el pago llegó a Umbral y descuenta la deuda.
            try {
              const { data: { session } } = await supabase.auth.getSession();
              const res = await fetch("/api/commission/confirm", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` },
                body: JSON.stringify({ orderId: data.orderID }),
              });
              const result = await res.json();
              if (!res.ok || !result.ok) throw new Error(result.error || "NO_VERIFICADO");
              toast.success(
                tL(lang, "¡Comisión pagada! Ya puedes seguir cobrando por PayPal.", "Commission paid! You can keep getting paid through PayPal."),
                { id: toastId },
              );
            } catch {
              // El webhook de PayPal lo confirma igual en unos segundos.
              toast.success(
                tL(lang, "Pago recibido. Lo estamos confirmando con PayPal; se reflejará en unos segundos.", "Payment received. We're confirming it with PayPal; it will show up in a few seconds."),
                { id: toastId },
              );
            }
            setTimeout(() => router.push("/creator/dashboard"), 2500);
            return;
          }

          if (isProduct) {
            // La venta la registra el SERVIDOR tras verificar el pago con PayPal: acceso, comisión
            // de Umbral y, si la plata fue directo al creador, su deuda (el webhook es el respaldo).
            try {
              const { data: { session } } = await supabase.auth.getSession();
              const res = await fetch("/api/sales/confirm", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token || ""}` },
                body: JSON.stringify({ orderId: data.orderID }),
              });
              const result = await res.json();
              if (!res.ok || !result.ok) throw new Error(result.error || "NO_VERIFICADO");
              toast.success(tL(lang, "¡Pago confirmado! Ya tienes acceso.", "Payment confirmed! You now have access."), { id: toastId });
            } catch {
              toast.success(
                tL(lang, "Pago recibido. Lo estamos confirmando con PayPal; tu acceso se activa en unos segundos.", "Payment received. We're confirming it with PayPal; your access will be active in a few seconds."),
                { id: toastId },
              );
            }
            router.push(`/payment-success?slug=${searchParams.get("slug")}`);
            return;
          }

          if (isExtraNode) {
            // La comunidad nueva la crea el WEBHOOK al confirmar el pago con PayPal.
            toast.success(tL(lang, "¡Pago recibido! Estamos creando tu comunidad…", "Payment received! We're creating your community…"), { id: toastId });
            setTimeout(() => router.push("/creator/dashboard"), 3000);
            return;
          }

          // 🔁 Suscripción a una comunidad: el servidor la verifica con PayPal y da el acceso.
          // (Antes el navegador intentaba guardarla, la base de datos lo bloqueaba y salía
          // "Fallo de registro" aunque el pago sí entraba.)
          try {
            const res = await fetch("/api/subscriptions/confirm", {
              method: "POST",
              headers: await authJsonHeaders(),
              body: JSON.stringify({ subscriptionId: data.subscriptionID }),
            });
            const result = await res.json().catch(() => ({}));
            if (!res.ok || !result.ok) throw new Error(result.error || "PENDIENTE");
            toast.success(tL(lang, "¡Suscripción activa! Ya tienes acceso.", "Subscription active! You now have access."), { id: toastId });
          } catch {
            toast.success(
              tL(lang, "Suscripción recibida. La estamos confirmando con PayPal; tu acceso se activa en unos segundos.", "Subscription received. We're confirming it with PayPal; your access will be active in a few seconds."),
              { id: toastId },
            );
          }
          router.push(`/payment-success?slug=${searchParams.get("slug")}`);
        },
        onError: (err: any) => console.error("PayPal Error:", err),
      });

      if (paypalButtons.current && containerRef.current && isMounted.current) {
        window.requestAnimationFrame(async () => {
          try {
            await paypalButtons.current.render(containerRef.current);
            console.log("✅ [BÓVEDA]: Botones manifestados");
          } catch (e) {
            // Si la persona sale de la página (o los botones se rearman) mientras PayPal todavía
            // los dibuja, PayPal cancela ese dibujo ("zoid destroyed all components"). No afecta
            // ningún pago: solo se registra, en vez de quedar como error suelto en la página.
            if (isMounted.current) console.warn("PayPal no terminó de dibujar los botones:", e);
          }
        });
      }
    } catch (e) { console.warn("Fallo preventivo:", e); }
  }, [dbPlanId, isProduct, isFounding, isExtraNode, isP2P, isOneTimePayment, price, router, searchParams, user, communityId, isDataReady]);

  // Los botones de PayPal se arman SIEMPRE con la versión más reciente (usuario, precio...): si el
  // SDK termina de cargar tarde, no puede pisar los botones buenos con unos armados antes de tiempo.
  const initPaypalRef = useRef(initPaypal);
  useEffect(() => {
    initPaypalRef.current = initPaypal;
  }, [initPaypal]);

  // --- 🦊 METAMASK Y WEB3 ---
  const handleMetaMaskPayment = async () => {
    let helioUrl = "";
    if (isFounding) {
      helioUrl = "https://moonpay.hel.io/pay/69aa00e9e59cffc58e29dd27";
    } else if (isExtraNode) {
      helioUrl = "https://moonpay.hel.io/pay/69aa5923afbfd0faa0f09255";
    } else {
      const { data } = await supabase.from("communities").select("helio_link").eq("id", communityId).single();
      if (!data?.helio_link) return toast.error("Pasarela Web3 no configurada.");
      helioUrl = data.helio_link;
    }

    const pId = isP2P ? orderId : isExtraNode ? `EXTRA_NODE|${searchParams.get("pending_id")}` : communityId || "founding";
    window.open(`${helioUrl}?customer_id=${user?.id}&product_id=${pId}`, "_blank");
  };

  // --- 🛰️ BLOQUE 3: CARGADOR DEL SDK (ESTABILIZADO) ---
  useEffect(() => {
    if (!isDataReady) return;

    const vaultValue = isOneTimePayment ? "false" : "true";
    const clientId = "AVl_ESzzmiCqI3QQAFvGwgik4GGqW-UQmlwUAnpvVHPWPS5dsAj0DZlV8sqwPY5FE0enKod0CpOSkGWj";
    const scriptSrc = `https://www.paypal.com/sdk/js?client-id=${clientId}&currency=USD&intent=${intent}&vault=${vaultValue}&locale=en_US`;

    // 🛡️ RADAR DE DUPLICADOS: Si el script exacto ya existe, solo renderizamos.
    const existingScript = document.querySelector(`script[src="${scriptSrc}"]`);

    if (existingScript && window.paypal) {
      setTimeout(() => initPaypalRef.current(), 100);
    } else {
      // Si la configuración cambió (ej. de suscripción a pago único), limpiamos y cargamos de nuevo.
      document.querySelectorAll('script[src*="paypal.com/sdk/js"]').forEach((s) => s.remove());
      if (containerRef.current) containerRef.current.innerHTML = "";

      const script = document.createElement("script");
      script.src = scriptSrc;
      script.async = true;
      script.onload = () => {
        if (isMounted.current) setTimeout(() => initPaypalRef.current(), 100);
      };
      document.body.appendChild(script);
    }
  }, [isOneTimePayment, intent, isDataReady, initPaypal]);

  return (
    <div className="relative bg-[#0a0a0a] border border-white/10 p-10 rounded-[40px] max-w-md mx-auto text-center shadow-2xl">
      <Toaster theme="dark" richColors />
      <h2 className="text-2xl font-black text-white italic uppercase mb-2">
        {isP2P ? "ENERGY_ARBITRAGE" : isPredator ? "MARKETPREDATOR" : isCredits ? (tL(lang, "RECARGA DE ENERGÍA", "ENERGY RECHARGE")) : isWhiteLabel ? "WHITE-LABEL" : isCommission ? tL(lang, "PAGAR COMISIÓN", "PAY COMMISSION") : isProduct ? "UNLOCK_PROTOCOL" : "JOIN_NETWORK"}
      </h2>
      <p className={`text-5xl font-black text-blue-500 italic ${isCommission ? "mb-4" : "mb-10"}`}>${price.toFixed(2)}</p>
      {isCommission && (
        <p className="text-gray-400 text-[13px] leading-relaxed mb-8">
          {tL(
            lang,
            "Es la comisión de Umbral por tus ventas cobradas por PayPal. Al pagarla, el sistema lo confirma con PayPal y tu deuda queda en cero.",
            "This is Umbral's commission on your sales paid through PayPal. Once you pay it, the system confirms it with PayPal and what you owe goes back to zero.",
          )}
        </p>
      )}

      {/* PADDLE BOTÓN (oculto para MarketPredator, recarga de energía, white-label y comisión: solo PayPal) */}
      {!isPredator && !isCredits && !isWhiteLabel && !isCommission && (
      <button
        onClick={async () => {
          const pInstance = paddle || (window as any).Paddle;
          if (pInstance) {
            pInstance.Checkout.open({
              settings: { displayMode: "overlay", theme: "dark", locale: lang },
              items: [{
                price: {
                  name: isFounding ? "FOUNDING_MEMBERSHIP" : isProduct ? "PRODUCT_ACCESS" : "COMMUNITY_ACCESS",
                  unitPrice: { currencyCode: "USD", amount: (price * 100).toString() },
                },
                quantity: 1,
              }],
              customData: {
                custom_id: isExtraNode ? `EXTRA_NODE|${searchParams.get("pending_id")}` : isFounding ? `founding|${user?.id}` : isProduct ? `${searchParams.get("id")}|${user?.id}` : `${communityId}|${user?.id}`,
              },
            });
          } else {
            toast.error("Sincronizando pasarela...");
            window.location.reload();
          }
        }}
        className="w-full bg-white text-black py-4 rounded-[18px] font-[1000] uppercase text-[10px] tracking-[0.3em] transition-all hover:bg-emerald-500 hover:text-white flex items-center justify-center gap-2 mb-4 shadow-[0_10px_30px_rgba(255,255,255,0.05)] active:scale-95"
      >
        <span className="text-lg">💳</span> {tL(lang, "Pagar con Tarjeta / Apple Pay", "Pay with Card / Apple Pay")}
      </button>
      )}
{/* PAYPAL CONTAINER BLINDADO (requiere sesión; sin ella PayPal no puede crear la orden) */}
      {user ? (
      <div
        id="paypal-stable-container"
        ref={containerRef}
        className={`min-h-[150px] w-full flex flex-col items-center justify-center transition-all duration-1000 ease-out relative z-10 ${
          isDataReady ? "opacity-100 scale-100" : "opacity-0 scale-95 blur-md"
        }`}
      >
        {!isDataReady && (
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest italic">
              {tL(lang, "Sincronizando Pasarela...", "Synchronizing Gateway...")}
            </p>
          </div>
        )}
      </div>
      ) : (
      <div className="min-h-[120px] flex flex-col items-center justify-center gap-3 p-4 rounded-2xl bg-blue-600/10 border border-blue-500/30">
        <p className="text-[11px] font-black uppercase tracking-widest text-blue-400">
          {tL(lang, "Inicia sesión para pagar", "Log in to pay")}
        </p>
        <a href="/login?redirect=/predator" className="inline-block bg-white text-black text-[10px] font-black px-6 py-2 rounded-full uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all">
          {tL(lang, "Iniciar sesión", "Log in")}
        </a>
      </div>
      )}

      {/* 🇨🇴 PESOS (Nequi, PSE o tarjeta con Wompi): solo aparece cuando el admin activó los cobros en pesos */}
      {user && (isPredator || isCredits || isWhiteLabel || isCommission) && (
        <PesosPayButton
          product={isPredator ? "PREDATOR" : isCredits ? "IA_ENERGY" : isWhiteLabel ? "WHITELABEL" : "COMMISSION"}
          tier={isCredits ? price : undefined}
          tenantId={isWhiteLabel ? searchParams.get("tenant") : undefined}
          priceUsd={price}
          lang={lang}
          onPaid={() => router.push(isPredator ? "/predator" : isCredits ? "/dashboard" : isWhiteLabel ? "/white-label" : "/creator/dashboard")}
        />
      )}
      {/* 🪙 CRIPTO (productos de Umbral): solo aparece cuando el admin activó los cobros con cripto */}
      {user && (isPredator || isCredits || isWhiteLabel || isCommission) && (
        <CryptoPayButton
          product={isPredator ? "PREDATOR" : isCredits ? "IA_ENERGY" : isWhiteLabel ? "WHITELABEL" : "COMMISSION"}
          tier={isCredits ? price : undefined}
          tenantId={isWhiteLabel ? searchParams.get("tenant") : undefined}
          lang={lang}
          onPaid={() => router.push(isPredator ? "/predator" : isCredits ? "/dashboard" : isWhiteLabel ? "/white-label" : "/creator/dashboard")}
        />
      )}

      {/* METAMASK BOTÓN. Escondido hasta que estos pagos se confirmen (ver lib/config). */}
      {LEGACY_CRYPTO_LINKS_ENABLED && (searchParams.get("type") === "founding" || searchParams.get("type") === "extra_node") && (
        <button onClick={handleMetaMaskPayment} className="w-full mt-6 group relative p-[1px] rounded-2xl bg-gradient-to-br from-orange-600 via-orange-500 to-amber-600 transition-all duration-500 hover:scale-[1.02] shadow-[0_0_40px_rgba(234,179,8,0.2)] hover:shadow-[0_0_60px_rgba(234,179,8,0.4)] overflow-hidden">
          <div className="flex items-center justify-center gap-4 w-full h-full bg-[#050505] hover:bg-transparent transition-all duration-700 py-5 rounded-2xl px-6 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <svg className="w-12 h-12 group-hover:rotate-[12deg] transition-transform duration-500 drop-shadow-2xl" viewBox="0 0 142 136.878" xmlns="http://www.w3.org/2000/svg">
              <path fill="#FF5C16" d="M132.682,132.192l-30.583-9.106l-23.063,13.787l-16.092-0.007l-23.077-13.78l-30.569,9.106L0,100.801l9.299-34.839L0,36.507L9.299,0l47.766,28.538h27.85L132.682,0l9.299,36.507l-9.299,29.455l9.299,34.839L132.682,132.192z"/>
              <path fill="#FF5C16" d="M9.305,0l47.767,28.558l-1.899,19.599L9.305,0z M39.875,100.814l21.017,16.01l-21.017,6.261C39.875,123.085,39.875,100.814,39.875,100.814z M59.212,74.345l-4.039-26.174L29.317,65.97l-0.014-0.007v0.013l0.08,18.321l10.485-9.951L59.212,74.345z M132.682,0L84.915,28.558l1.893,19.599L132.682,0z M102.113,100.814l-21.018,16.01l21.018,6.261V100.814z M112.678,65.975h0.007H112.678v-0.013l-0.006,0.007L86.815,48.171l-4.039,26.174h19.336l10.492,9.95C112.604,84.295,112.678,65.975,112.678,65.975z"/>
              <path fill="#E34807" d="M39.868,123.085l-30.569,9.106L0,100.814h39.868C39.868,100.814,39.868,123.085,39.868,123.085z M59.205,74.338l5.839,37.84l-8.093-21.04L29.37,84.295l10.491-9.956h19.344L59.205,74.338z M102.112,123.085l30.57,9.106l9.299-31.378h-39.869C102.112,100.814,102.112,123.085,102.112,123.085z M82.776,74.338l-5.839,37.84l8.092-21.04l27.583-6.843l-10.498-9.956H82.776V74.338z"/>
              <path fill="#FF8D5D" d="M0,100.801l9.299-34.839h19.997l0.073,18.327l27.584,6.843l8.092,21.039l-4.16,4.633l-21.017-16.01H0V100.801z M141.981,100.801l-9.299-34.839h-19.998l-0.073,18.327l-27.582,6.843l-8.093,21.039l4.159,4.633l21.018-16.01h39.868V100.801z M84.915,28.538h-27.85l-1.891,19.599l9.872,64.013h11.891l9.878-64.013L84.915,28.538z"/>
              <path fill="#661800" d="M9.299,0L0,36.507l9.299,29.455h19.997l25.87-17.804L9.299,0z M53.426,81.938h-9.059l-4.932,4.835l17.524,4.344l-3.533-9.186V81.938z M132.682,0l9.299,36.507l-9.299,29.455h-19.998L86.815,48.158L132.682,0z M88.568,81.938h9.072l4.932,4.841l-17.544,4.353l3.54-9.201V81.938z M79.029,124.385l2.067-7.567l-4.16-4.633h-11.9l-4.159,4.633l2.066,7.567"/>
              <path fill="#C0C4CD" d="M79.029,124.384v12.495H62.945v-12.495L79.029,124.384z"/>
              <path fill="#E7EBF6" d="M39.875,123.072l23.083,13.8v-12.495l-2.067-7.566C60.891,116.811,39.875,123.072,39.875,123.072z M102.113,123.072l-23.084,13.8v-12.495l2.067-7.566C81.096,116.811,102.113,123.072,102.113,123.072z"/>
            </svg>
            <div className="flex flex-col items-start text-left font-bold text-white">
              <span className="text-[10px] text-orange-400 uppercase tracking-[0.4em] leading-none mb-1 group-hover:text-white transition-colors duration-300">
                {tL(lang, "SOBERANÍA WEB3", "WEB3 SOVEREIGNTY")}
              </span>
              <span className="text-sm tracking-widest uppercase italic">
                {tL(lang, "PAGAR CON METAMASK", "PAY WITH METAMASK")}
              </span>
            </div>
            <div className="ml-auto bg-orange-500/10 border border-orange-500/20 px-3 py-1.5 rounded-lg text-[10px] font-black text-orange-400 group-hover:bg-white group-hover:text-orange-600 transition-all duration-500">USDC</div>
          </div>
        </button>
      )}
    </div>
  );
}

export default function MembershipPage() {
  return (
    <main className="min-h-screen bg-transparent flex items-center justify-center p-6 pt-32 text-white">
      <Suspense fallback={<div>Iniciando...</div>}>
        <MembershipContent />
      </Suspense>
    </main>
  );
}
