"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { tL } from "@/lib/languages";
import { authJsonHeaders } from "@/lib/auth-fetch";
import { copFromUsd, formatCop } from "@/lib/cop";

/**
 * 🇨🇴 "Pagar en pesos" (Nequi, PSE o tarjeta, con Wompi) para los productos de Umbral:
 * MarketPredator, créditos de IA, marca blanca y comisión. Solo aparece cuando el admin activó los
 * cobros en pesos. Abre el checkout de Wompi en otra pestaña y se queda esperando: cada pocos
 * segundos le pregunta al servidor si ya se pagó (el servidor lo confirma con Wompi y entrega).
 *
 * Props: product, tier (créditos: 9, 29 o 99), tenantId (marca blanca), priceUsd (para mostrar el
 * precio en pesos; el cobro lo decide el servidor), lang, onPaid (al confirmarse el pago).
 */

type Product = "PREDATOR" | "IA_ENERGY" | "WHITELABEL" | "COMMISSION";
type Phase = "idle" | "creating" | "waiting" | "paid" | "declined" | "review" | "error";

const POLL_MS = 4000;
const POLL_LIMIT_MS = 30 * 60_000;

export default function PesosPayButton({
  product,
  tier,
  tenantId,
  priceUsd,
  lang,
  onPaid,
}: {
  product: Product;
  tier?: number;
  tenantId?: string | null;
  priceUsd: number;
  lang: string;
  onPaid: () => void;
}) {
  const [config, setConfig] = useState<{ enabled: boolean; copPerUsd: number; sandbox: boolean }>({ enabled: false, copPerUsd: 0, sandbox: false });
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [charge, setCharge] = useState<{ id: string; checkoutUrl: string; amountCop: number } | null>(null);
  const started = useRef(0);
  const paidOnce = useRef(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/pesos/checkout", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (alive) setConfig({ enabled: d?.enabled === true, copPerUsd: Number(d?.copPerUsd) || 0, sandbox: d?.sandbox === true });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const check = useCallback(async () => {
    if (!charge) return;
    try {
      const res = await fetch("/api/pesos/status", { method: "POST", headers: await authJsonHeaders(), body: JSON.stringify({ id: charge.id }) });
      const d = await res.json().catch(() => ({}));
      if (d?.status === "paid") {
        setPhase("paid");
        if (!paidOnce.current) {
          paidOnce.current = true;
          setTimeout(onPaid, 1500);
        }
      } else if (d?.status === "declined" || d?.status === "voided" || d?.status === "error") {
        setPhase("declined");
      } else if (d?.status === "review") {
        setPhase("review");
      }
    } catch {
      /* se vuelve a intentar en el siguiente turno */
    }
  }, [charge, onPaid]);

  // Mientras espera: pregunta cada pocos segundos y también al volver a esta pestaña.
  useEffect(() => {
    if (phase !== "waiting" || !charge) return;
    const timer = setInterval(() => {
      if (Date.now() - started.current > POLL_LIMIT_MS) {
        clearInterval(timer);
        return;
      }
      if (!document.hidden) check();
    }, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [phase, charge, check]);

  if (!config.enabled) return null;

  const pesos = copFromUsd(priceUsd, config.copPerUsd);

  const errorText = (code: string) => {
    if (code === "PESOS_APAGADO") return tL(lang, "Los pagos en pesos no están disponibles en este momento.", "Payments in pesos aren't available right now.");
    if (code === "PESOS_EN_PRUEBA") return tL(lang, "Los pagos en pesos todavía están en prueba.", "Payments in pesos are still being tested.");
    if (code === "MONTO_MUY_BAJO") return tL(lang, "El monto es muy bajo para pagarlo en pesos. Usa PayPal.", "The amount is too low to pay in pesos. Use PayPal.");
    if (code === "RATE_LIMIT") return tL(lang, "Creaste varios cobros seguidos. Espera unos minutos.", "You created several payments in a row. Wait a few minutes.");
    if (code === "SIN_COMISION_PENDIENTE") return tL(lang, "No tienes comisión pendiente.", "You have no pending fee.");
    if (code === "NO_AUTENTICADO") return tL(lang, "Inicia sesión para pagar.", "Log in to pay.");
    return tL(lang, "No se pudo crear el pago en pesos. Inténtalo de nuevo.", "Couldn't create the payment in pesos. Try again.");
  };

  const start = async () => {
    setMessage("");
    setPhase("creating");
    paidOnce.current = false;
    // La pestaña se abre ya (en el clic) para que el navegador no la bloquee.
    const win = window.open("", "_blank");
    try {
      const res = await fetch("/api/pesos/checkout", {
        method: "POST",
        headers: await authJsonHeaders(),
        body: JSON.stringify({ product, tier, tenantId: tenantId || undefined }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.checkoutUrl) throw new Error(d?.error || "ERROR");
      started.current = Date.now();
      setCharge({ id: d.id, checkoutUrl: d.checkoutUrl, amountCop: Number(d.amountCop) || pesos });
      setPhase("waiting");
      if (win) {
        win.opener = null;
        win.location.href = d.checkoutUrl;
      } else {
        window.location.href = d.checkoutUrl;
      }
    } catch (e: any) {
      if (win) win.close();
      setPhase("error");
      setMessage(errorText(String(e?.message || "")));
    }
  };

  if (phase === "waiting" || phase === "paid" || phase === "declined" || phase === "review") {
    return (
      <div className="w-full mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-left" role="status" aria-live="polite">
        {phase === "waiting" && (
          <>
            <p className="font-bold text-white flex items-center gap-2">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-amber-400 animate-pulse" />
              {tL(lang, "Esperando tu pago…", "Waiting for your payment…")}
            </p>
            <p className="mt-2 text-[13px] text-gray-400 leading-relaxed">
              {tL(
                lang,
                "Paga {m} en la pestaña de Wompi con Nequi, PSE o tarjeta. Cuando termines, esta página se actualiza sola.",
                "Pay {m} in the Wompi tab with Nequi, PSE or card. When you're done, this page updates by itself.",
              ).replace("{m}", formatCop(charge?.amountCop || pesos))}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {charge && (
                <a href={charge.checkoutUrl} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-full bg-white text-black text-[13px] font-bold">
                  {tL(lang, "Abrir la página de pago", "Open the payment page")}
                </a>
              )}
              <button type="button" onClick={check} className="px-4 py-2 rounded-full border border-white/15 text-[13px] font-bold text-white hover:bg-white/5">
                {tL(lang, "Ya pagué: revisar ahora", "I paid: check now")}
              </button>
            </div>
          </>
        )}
        {phase === "paid" && <p className="font-bold text-emerald-300">{tL(lang, "¡Pago confirmado! Activando lo que compraste…", "Payment confirmed! Activating your purchase…")}</p>}
        {phase === "declined" && (
          <>
            <p className="font-bold text-white">{tL(lang, "El pago no se aprobó. No se te cobró nada.", "The payment wasn't approved. You weren't charged.")}</p>
            <button type="button" onClick={() => setPhase("idle")} className="mt-3 px-4 py-2 rounded-full bg-white text-black text-[13px] font-bold">
              {tL(lang, "Intentar de nuevo", "Try again")}
            </button>
          </>
        )}
        {phase === "review" && (
          <p className="text-[13px] text-amber-200 leading-relaxed">
            {tL(
              lang,
              "Recibimos un pago que no coincide con el cobro (monto o enlace distinto). Lo revisamos a mano y te escribimos por soporte.",
              "We received a payment that doesn't match the charge (different amount or link). We'll review it by hand and contact you through support.",
            )}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="w-full mt-6">
      <button
        type="button"
        onClick={start}
        disabled={phase === "creating"}
        className="w-full flex flex-col items-center justify-center gap-1 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 py-4 px-4 text-emerald-100 hover:bg-emerald-400/20 disabled:opacity-60 transition-colors"
      >
        <span className="flex items-center gap-3 font-black text-[12px] uppercase tracking-[0.25em]">
          <span aria-hidden className="text-lg">🇨🇴</span>
          {phase === "creating" ? tL(lang, "Creando el pago…", "Creating the payment…") : tL(lang, "Pagar en pesos", "Pay in pesos")}
        </span>
        <span className="text-[12px] text-emerald-200/80">
          {tL(lang, "Nequi, PSE o tarjeta", "Nequi, PSE or card")}
          {pesos > 0 ? ` · ${formatCop(pesos)}` : ""}
          {config.sandbox ? ` · ${tL(lang, "prueba", "test")}` : ""}
        </span>
      </button>
      {message && (
        <p className="mt-2 text-[13px] text-red-300" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
