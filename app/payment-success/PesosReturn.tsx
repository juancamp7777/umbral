"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";
import { authJsonHeaders } from "@/lib/auth-fetch";

/**
 * 🇨🇴 Regreso desde el checkout de Wompi (pago en pesos). Wompi agrega a la dirección el id de
 * la transacción; con eso el servidor le pregunta a Wompi cómo quedó el pago y, si se aprobó,
 * entrega lo comprado. Aquí solo se muestra el resultado (aprobado, rechazado, pendiente).
 * Props: id (nuestro cobro), txId (transacción de Wompi, puede no venir).
 */

type View = "checking" | "pending" | "paid" | "declined" | "review" | "login" | "error";

const DESTINATIONS: Record<string, string> = {
  PREDATOR: "/predator",
  IA_ENERGY: "/dashboard",
  WHITELABEL: "/white-label",
  COMMISSION: "/creator/dashboard",
};

const POLL_MS = 5000;
const MAX_TRIES = 36; // unos 3 minutos: PSE y Nequi a veces tardan en confirmar

export default function PesosReturn({ id, txId }: { id: string; txId: string | null }) {
  const { lang } = useLang();
  const [view, setView] = useState<View>("checking");
  const [href, setHref] = useState("/");
  const tries = useRef(0);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const check = async () => {
      tries.current++;
      try {
        const res = await fetch("/api/pesos/status", {
          method: "POST",
          headers: await authJsonHeaders(),
          body: JSON.stringify({ id, txId: txId || undefined }),
        });
        const d = await res.json().catch(() => ({}));
        if (!alive) return;
        if (res.status === 401) return setView("login");
        if (!res.ok) return setView("error");
        if (d?.product && DESTINATIONS[d.product]) setHref(DESTINATIONS[d.product]);
        if (d?.status === "paid") return setView("paid");
        if (d?.status === "declined" || d?.status === "voided" || d?.status === "error") return setView("declined");
        if (d?.status === "review") return setView("review");
        setView("pending");
      } catch {
        if (!alive) return;
        setView("pending");
      }
      if (alive && tries.current < MAX_TRIES) timer = setTimeout(check, POLL_MS);
    };
    check();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [id, txId]);

  const box = "w-full max-w-md rounded-[32px] border border-white/10 bg-[#0b0a12] p-8 text-center text-white";
  const button = "inline-block mt-6 px-6 py-3 rounded-full bg-white text-black text-sm font-bold";

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <section className={box} role="status" aria-live="polite">
        {(view === "checking" || view === "pending") && (
          <>
            <div aria-hidden className="mx-auto mb-5 h-10 w-10 rounded-full border-4 border-white/10 border-t-emerald-400 animate-spin" />
            <h1 className="font-display text-xl font-bold">
              {view === "checking" ? tL(lang, "Revisando tu pago…", "Checking your payment…") : tL(lang, "Tu pago está en proceso", "Your payment is in progress")}
            </h1>
            {view === "pending" && (
              <p className="mt-3 text-[14px] text-white/60 leading-relaxed">
                {tL(
                  lang,
                  "Con PSE o Nequi la confirmación puede tardar unos minutos. No cierres esta página: se actualiza sola.",
                  "With PSE or Nequi the confirmation can take a few minutes. Don't close this page: it updates by itself.",
                )}
              </p>
            )}
          </>
        )}
        {view === "paid" && (
          <>
            <p aria-hidden className="text-5xl mb-4">✅</p>
            <h1 className="font-display text-2xl font-bold">{tL(lang, "¡Pago confirmado!", "Payment confirmed!")}</h1>
            <p className="mt-3 text-[14px] text-white/60">{tL(lang, "Ya activamos lo que compraste.", "Your purchase is now active.")}</p>
            <Link href={href} className={button}>
              {tL(lang, "Ir a mi compra", "Go to my purchase")}
            </Link>
          </>
        )}
        {view === "declined" && (
          <>
            <h1 className="font-display text-2xl font-bold">{tL(lang, "El pago no se aprobó", "The payment wasn't approved")}</h1>
            <p className="mt-3 text-[14px] text-white/60">{tL(lang, "No se te cobró nada. Puedes intentarlo de nuevo.", "You weren't charged. You can try again.")}</p>
            <Link href={href} className={button}>
              {tL(lang, "Volver", "Go back")}
            </Link>
          </>
        )}
        {view === "review" && (
          <>
            <h1 className="font-display text-xl font-bold">{tL(lang, "Estamos revisando tu pago", "We're reviewing your payment")}</h1>
            <p className="mt-3 text-[14px] text-amber-200 leading-relaxed">
              {tL(
                lang,
                "Recibimos un pago que no coincide con el cobro (monto o enlace distinto). Lo revisamos a mano y te escribimos por soporte.",
                "We received a payment that doesn't match the charge (different amount or link). We'll review it by hand and contact you through support.",
              )}
            </p>
          </>
        )}
        {view === "login" && (
          <>
            <h1 className="font-display text-xl font-bold">{tL(lang, "Inicia sesión para ver tu compra", "Log in to see your purchase")}</h1>
            <Link href="/login" className={button}>
              {tL(lang, "Iniciar sesión", "Log in")}
            </Link>
          </>
        )}
        {view === "error" && (
          <>
            <h1 className="font-display text-xl font-bold">{tL(lang, "No pudimos revisar tu pago", "We couldn't check your payment")}</h1>
            <p className="mt-3 text-[14px] text-white/60">
              {tL(lang, "Si pagaste, se confirma solo en unos minutos. Si no aparece, escríbenos por soporte.", "If you paid, it confirms by itself in a few minutes. If it doesn't show up, contact support.")}
            </p>
            <Link href="/support" className={button}>
              {tL(lang, "Ir a soporte", "Go to support")}
            </Link>
          </>
        )}
      </section>
    </main>
  );
}
