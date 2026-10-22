"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { tL } from "@/lib/languages";
import { authJsonHeaders } from "@/lib/auth-fetch";

/**
 * 🪙 "Pagar con cripto" para los productos de Umbral (MarketPredator, créditos de IA, marca
 * blanca y comisión). Solo aparece cuando el admin activó los cobros con cripto.
 * Abre la página de pago de Helio en otra pestaña y se queda esperando: cada pocos segundos le
 * pregunta al servidor si ya se pagó (el servidor lo confirma con Helio y entrega lo comprado).
 */

type Product = "PREDATOR" | "IA_ENERGY" | "WHITELABEL" | "COMMISSION";
type Phase = "idle" | "creating" | "waiting" | "paid" | "expired" | "review" | "error";

const POLL_MS = 4000;
const POLL_LIMIT_MS = 30 * 60_000;

export default function CryptoPayButton({
  product,
  tier,
  tenantId,
  lang,
  onPaid,
}: {
  product: Product;
  tier?: number;
  tenantId?: string | null;
  lang: string;
  onPaid: () => void;
}) {
  const [enabled, setEnabled] = useState(false);
  const [network, setNetwork] = useState<{ currency: string | null; chain: string | null }>({ currency: null, chain: null });
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState("");
  const [charge, setCharge] = useState<{ id: string; pageUrl: string } | null>(null);
  const started = useRef(0);
  const paidOnce = useRef(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/crypto/checkout", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setEnabled(d?.enabled === true);
        setNetwork({ currency: d?.currency || null, chain: d?.chain || null });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const check = useCallback(async () => {
    if (!charge) return;
    try {
      const res = await fetch("/api/crypto/status", { method: "POST", headers: await authJsonHeaders(), body: JSON.stringify({ id: charge.id }) });
      const d = await res.json().catch(() => ({}));
      if (d?.status === "paid") {
        setPhase("paid");
        if (!paidOnce.current) {
          paidOnce.current = true;
          setTimeout(onPaid, 1500);
        }
      } else if (d?.status === "expired") {
        setPhase("expired");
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

  if (!enabled) return null;

  const errorText = (code: string) => {
    if (code === "CRIPTO_APAGADO") return tL(lang, "Los pagos con cripto no están disponibles en este momento.", "Crypto payments aren't available right now.");
    if (code === "HELIO_NO_RESPONDE") return tL(lang, "La pasarela de cripto no respondió. Inténtalo en un momento.", "The crypto gateway didn't respond. Try again in a moment.");
    if (code === "RATE_LIMIT") return tL(lang, "Creaste varios cobros seguidos. Espera unos minutos.", "You created several payments in a row. Wait a few minutes.");
    if (code === "SIN_COMISION_PENDIENTE") return tL(lang, "No tienes comisión pendiente.", "You have no pending fee.");
    if (code === "NO_AUTENTICADO") return tL(lang, "Inicia sesión para pagar.", "Log in to pay.");
    return tL(lang, "No se pudo crear el pago con cripto. Inténtalo de nuevo.", "Couldn't create the crypto payment. Try again.");
  };

  const start = async () => {
    setMessage("");
    setPhase("creating");
    // La pestaña se abre ya (en el clic) para que el navegador no la bloquee.
    const win = window.open("", "_blank");
    try {
      const res = await fetch("/api/crypto/checkout", {
        method: "POST",
        headers: await authJsonHeaders(),
        body: JSON.stringify({ product, tier, tenantId: tenantId || undefined }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.pageUrl) throw new Error(d?.error || "ERROR");
      started.current = Date.now();
      setCharge({ id: d.id, pageUrl: d.pageUrl });
      setPhase("waiting");
      if (win) {
        win.opener = null;
        win.location.href = d.pageUrl;
      } else {
        window.location.href = d.pageUrl;
      }
    } catch (e: any) {
      if (win) win.close();
      setPhase("error");
      setMessage(errorText(String(e?.message || "")));
    }
  };

  const networkLabel = [network.currency, network.chain ? tL(lang, "red {c}", "{c} network").replace("{c}", network.chain) : null].filter(Boolean).join(" · ");

  if (phase === "waiting" || phase === "paid" || phase === "expired" || phase === "review") {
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
                "Paga en la pestaña de Helio. Puedes usar {n} u otra moneda: Helio la cambia sola. Cuando termines, esta página se actualiza sola.",
                "Pay in the Helio tab. You can use {n} or another coin: Helio converts it. When you're done, this page updates by itself.",
              ).replace("{n}", networkLabel || "USDC")}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {charge && (
                <a href={charge.pageUrl} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-full bg-white text-black text-[13px] font-bold">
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
        {phase === "expired" && (
          <>
            <p className="font-bold text-white">{tL(lang, "El cobro venció sin pago.", "The payment expired without being paid.")}</p>
            <button type="button" onClick={() => setPhase("idle")} className="mt-3 px-4 py-2 rounded-full bg-white text-black text-[13px] font-bold">
              {tL(lang, "Crear otro cobro", "Create a new payment")}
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
        className="w-full flex items-center justify-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 py-4 font-black text-[12px] uppercase tracking-[0.25em] text-amber-200 hover:bg-amber-400/20 disabled:opacity-60 transition-colors"
      >
        <span aria-hidden className="text-lg">🪙</span>
        {phase === "creating" ? tL(lang, "Creando el pago…", "Creating the payment…") : tL(lang, "Pagar con cripto", "Pay with crypto")}
        {networkLabel && <span className="ml-1 rounded-lg bg-black/30 px-2 py-1 text-[10px] tracking-[0.15em] text-amber-100">{networkLabel}</span>}
      </button>
      {message && <p className="mt-2 text-[13px] text-red-300" role="alert">{message}</p>}
    </div>
  );
}
