"use client";

/**
 * 💸 Comisión con Umbral (panel del creador).
 * Las ventas cobradas por PayPal le llegan completas al creador; aquí ve cuánto le debe a
 * Umbral, hasta cuándo puede pagarlo y el botón para pagarlo. Si debe $50 o más, o pasan
 * 15 días sin pagar, sus cobros por PayPal se pausan hasta que pague (regla de Juan).
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { tL } from "@/lib/languages";

type Status = {
  owed: number;
  paid: number;
  pending: number;
  due_at: string | null;
  blocked: boolean;
  limit_amount: number;
  limit_days: number;
};

const DATE_LOCALE: Record<string, string> = {
  es: "es",
  en: "en",
  pt: "pt-BR",
  de: "de-DE",
  ru: "ru-RU",
  fr: "fr-FR",
};

const money = (n: number) => `$${n.toFixed(2)}`;

export default function CommissionCard({ lang }: { lang: string }) {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    let alive = true;
    supabase.rpc("my_commission_status").then(({ data }) => {
      if (!alive || !data) return;
      setStatus({
        ...data,
        owed: Number(data.owed || 0),
        paid: Number(data.paid || 0),
        pending: Number(data.pending || 0),
        blocked: data.blocked === true,
        limit_amount: Number(data.limit_amount || 50),
        limit_days: Number(data.limit_days || 15),
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  // Nunca ha cobrado una venta directo por PayPal: no hay nada que mostrar.
  if (!status || status.owed <= 0) return null;

  const pending = status.pending;
  const dueDate = status.due_at
    ? new Date(status.due_at).toLocaleDateString(DATE_LOCALE[lang] || "en", {
        day: "numeric",
        month: "long",
      })
    : null;

  // Fondo oscuro sólido, como las tarjetas de estado del panel: se lee sobre cualquier fondo.
  const tone = status.blocked
    ? "border-red-500/40 bg-[#0a0a0a]"
    : pending > 0
      ? "border-amber-500/40 bg-[#0a0a0a]"
      : "border-emerald-500/30 bg-[#0a0a0a]";

  return (
    <section
      aria-labelledby="commission-title"
      className={`border ${tone} rounded-[30px] p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6 justify-between`}
    >
      <div className="min-w-0">
        <h2 id="commission-title" className="text-[13px] font-black text-white">
          {tL(lang, "Comisión con Umbral", "Commission with Umbral")}
        </h2>

        {pending <= 0 ? (
          <p className="text-emerald-300 text-[14px] mt-2">
            {tL(lang, "Estás al día. No debes nada.", "You're all set. You don't owe anything.")}
          </p>
        ) : (
          <>
            <p className="text-3xl font-[1000] italic tracking-tighter text-white mt-2">
              {money(pending)}
            </p>
            <p
              className={`text-[13px] leading-relaxed mt-2 ${status.blocked ? "text-red-300" : "text-amber-200/90"}`}
            >
              {status.blocked
                ? tL(
                    lang,
                    "Tus cobros por PayPal están pausados. Paga tu comisión y se reactivan al instante.",
                    "Your PayPal payments are paused. Pay your commission and they're back on instantly.",
                  )
                : tL(
                    lang,
                    "Págala antes de que llegue a $50 o antes del {fecha} para seguir cobrando por PayPal.",
                    "Pay it before it reaches $50 or by {fecha} to keep getting paid through PayPal.",
                  ).replace("{fecha}", dueDate ?? "")}
            </p>
          </>
        )}

        <p className="text-gray-500 text-[12px] leading-relaxed mt-3">
          {tL(
            lang,
            "Tus ventas por PayPal te llegan completas; esta es la parte de Umbral.",
            "Your PayPal sales reach you in full; this is Umbral's share.",
          )}{" "}
          {tL(lang, "Total pagado:", "Total paid:")} {money(status.paid)}
        </p>
      </div>

      {pending > 0 && (
        <Link
          href={`/membership?type=commission&price=${pending.toFixed(2)}`}
          className={`shrink-0 text-center px-8 py-4 rounded-2xl font-black uppercase text-[11px] tracking-[0.25em] transition-all ${
            status.blocked
              ? "bg-red-600 text-white hover:bg-red-500"
              : "bg-white text-black hover:bg-amber-400"
          }`}
        >
          {tL(lang, "Pagar comisión", "Pay commission")}
        </Link>
      )}
    </section>
  );
}
