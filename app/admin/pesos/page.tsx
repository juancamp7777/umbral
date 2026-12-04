"use client";

import { useCallback, useEffect, useState } from "react";
import { tL } from "@/lib/languages";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import { authJsonHeaders } from "@/lib/auth-fetch";
import { copFromUsd, formatCop, MAX_COP_PER_USD, MIN_COP_PER_USD } from "@/lib/cop";

/**
 * 🇨🇴 Activar los cobros en pesos con Wompi (solo el admin).
 * Muestra qué llaves de Wompi están puestas en Vercel (sin mostrarlas), la dirección de avisos que
 * hay que pegar en el panel de Wompi y cuántos pesos se cobran por dólar. Con un botón comprueba
 * la llave con Wompi y deja activo "Pagar en pesos" en MarketPredator, créditos de IA, marca
 * blanca y comisión.
 */

type KeyStatus = {
  public: boolean;
  private: boolean;
  events: boolean;
  integrity: boolean;
  environment: "sandbox" | "production" | null;
  mixed: boolean;
  badFormat: boolean;
};
type State = {
  keys: KeyStatus;
  settings: { enabled: boolean; copPerUsd: number; environment: "sandbox" | "production" | null; merchantName: string | null; activatedAt: string | null };
  eventsUrl: string;
};

export default function AdminPesosPage() {
  const { isAdmin, isLoading } = useAuth();
  const { lang } = useLang();
  const [state, setState] = useState<State | null>(null);
  const [rate, setRate] = useState("");
  const [busy, setBusy] = useState<"" | "activate" | "rate" | "disable">("");
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const errorText = useCallback(
    (code: string) => {
      const map: Record<string, string> = {
        FALTAN_LLAVES: tL(lang, "Faltan llaves de Wompi en Vercel.", "Wompi keys are missing in Vercel."),
        LLAVES_MEZCLADAS: tL(lang, "La llave pública y la privada son de ambientes distintos: las dos tienen que ser de prueba o las dos reales.", "The public and private keys are from different environments: both must be test keys or both live keys."),
        LLAVES_RARAS: tL(lang, "Alguna llave no tiene el formato de Wompi (pub_… o prv_…). Revisa que no se hayan cruzado.", "A key doesn't have Wompi's format (pub_… or prv_…). Check they weren't swapped."),
        LLAVE_PUBLICA_RECHAZADA: tL(lang, "Wompi no reconoció la llave pública.", "Wompi didn't recognize the public key."),
        WOMPI_NO_RESPONDE: tL(lang, "Wompi no respondió. Inténtalo en un momento.", "Wompi didn't respond. Try again in a moment."),
        TASA_INVALIDA: tL(lang, "Escribe cuántos pesos vale un dólar (entre {a} y {b}).", "Enter how many pesos a dollar is worth (between {a} and {b}).")
          .replace("{a}", MIN_COP_PER_USD.toLocaleString("es-CO"))
          .replace("{b}", MAX_COP_PER_USD.toLocaleString("es-CO")),
        FALTA_LA_TABLA: tL(lang, "Falta preparar la base de datos para los cobros en pesos. Avísame en el chat.", "The database isn't ready for payments in pesos yet. Let me know in the chat."),
        SOLO_ADMIN: tL(lang, "Solo el administrador puede hacer esto.", "Only the administrator can do this."),
      };
      return map[code] || tL(lang, "Algo falló. Inténtalo de nuevo.", "Something failed. Try again.");
    },
    [lang],
  );

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/pesos", { headers: await authJsonHeaders(), cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setState(d as State);
      setRate(String((d as State).settings.copPerUsd));
    } else setMsg({ ok: false, text: errorText(d?.error || "") });
  }, [errorText]);

  useEffect(() => {
    if (!isLoading && isAdmin) load();
  }, [isLoading, isAdmin, load]);

  const post = async (action: string) => {
    setBusy(action as typeof busy);
    setMsg(null);
    const res = await fetch("/api/admin/pesos", {
      method: "POST",
      headers: await authJsonHeaders(),
      body: JSON.stringify({ action, copPerUsd: Number(rate.replace(/[^\d]/g, "")) }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) return setMsg({ ok: false, text: errorText(d?.error || "") });
    if (action === "activate") setMsg({ ok: true, text: tL(lang, "Listo: los cobros en pesos quedaron activos.", "Done: payments in pesos are now active.") });
    if (action === "rate") setMsg({ ok: true, text: tL(lang, "Guardado.", "Saved.") });
    if (action === "disable") setMsg({ ok: true, text: tL(lang, "Cobros en pesos apagados. El botón ya no se muestra.", "Payments in pesos turned off. The button is no longer shown.") });
    load();
  };

  const copy = async () => {
    if (!state) return;
    try {
      await navigator.clipboard.writeText(state.eventsUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* el navegador no dejó copiar: la dirección sigue a la vista */
    }
  };

  if (isLoading) return <main className="min-h-screen grid place-items-center text-white/50 text-sm">{tL(lang, "Cargando…", "Loading…")}</main>;
  if (!isAdmin) {
    return (
      <main className="min-h-screen grid place-items-center px-4 text-center text-white">
        <p className="text-white/60">{tL(lang, "Solo el administrador puede ver esta página.", "Only the administrator can see this page.")}</p>
      </main>
    );
  }

  const card = "rounded-3xl border border-white/10 bg-[#0b0a12] p-6";
  const k = state?.keys;
  const keysOk = !!k && k.public && k.private && k.events && k.integrity && !k.mixed && !k.badFormat && !!k.environment;
  const s = state?.settings;
  const rateNumber = Number(rate.replace(/[^\d]/g, ""));
  const sameEnv = !!s?.environment && s.environment === k?.environment;
  const active = !!s?.enabled && sameEnv;
  const keyRows: [boolean | undefined, string][] = [
    [k?.public, "WOMPI_PUBLIC_KEY"],
    [k?.private, "WOMPI_PRIVATE_KEY"],
    [k?.events, "WOMPI_EVENTS_SECRET"],
    [k?.integrity, "WOMPI_INTEGRITY_SECRET"],
  ];

  return (
    <main className="min-h-screen pt-24 pb-20 px-4 text-white">
      <div className="max-w-2xl mx-auto space-y-6">
        <header>
          <h1 className="font-display text-3xl font-bold">{tL(lang, "Cobros en pesos", "Payments in pesos")}</h1>
          <p className="text-white/55 mt-1">
            {tL(
              lang,
              "Para que tus clientes paguen MarketPredator, créditos de IA, la marca blanca y la comisión con Nequi, PSE o tarjeta, en pesos. Usa Wompi, la pasarela de Bancolombia.",
              "So your clients can pay MarketPredator, AI credits, the white label and the fee with Nequi, PSE or card, in Colombian pesos. It uses Wompi, Bancolombia's gateway.",
            )}
          </p>
        </header>

        <section className={card} aria-labelledby="keys-title">
          <h2 id="keys-title" className="font-display text-lg font-bold">{tL(lang, "Llaves de Wompi", "Wompi keys")}</h2>
          {!state ? (
            <p className="text-white/40 text-sm mt-2">{tL(lang, "Revisando…", "Checking…")}</p>
          ) : (
            <>
              <ul className="mt-3 space-y-1.5 text-sm">
                {keyRows.map(([ok, name]) => (
                  <li key={name}>
                    {ok ? "✅" : "❌"} <code className="text-white/80">{name}</code>
                  </li>
                ))}
              </ul>
              {k?.environment && (
                <p className="mt-3 text-[13px] text-white/60">
                  {k.environment === "sandbox"
                    ? tL(lang, "Son llaves de prueba: no se mueve plata y solo tú ves el botón para probar.", "These are test keys: no money moves and only you see the button to test it.")
                    : tL(lang, "Son llaves reales: los pagos son de verdad.", "These are live keys: payments are real.")}
                </p>
              )}
              {!keysOk && (
                <p className="mt-3 text-[13px] text-amber-200">
                  {k?.mixed
                    ? errorText("LLAVES_MEZCLADAS")
                    : k?.badFormat
                      ? errorText("LLAVES_RARAS")
                      : tL(lang, "Ponlas en Vercel (Settings → Environment Variables, Production) y vuelve a publicar. Te guío paso a paso en el chat.", "Add them in Vercel (Settings → Environment Variables, Production) and redeploy. I'll guide you step by step in the chat.")}
                </p>
              )}
            </>
          )}
        </section>

        {state && (
          <section className={card} aria-labelledby="events-title">
            <h2 id="events-title" className="font-display text-lg font-bold">{tL(lang, "Dirección de avisos", "Notifications address")}</h2>
            <p className="mt-2 text-[13px] text-white/60">
              {tL(lang, "Pégala en Wompi como URL de eventos, tanto en pruebas como en producción.", "Paste it in Wompi as the events URL, in both test and production.")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <code className="rounded-xl bg-black/40 px-3 py-2 text-[13px] text-emerald-200 break-all">{state.eventsUrl}</code>
              <button type="button" onClick={copy} className="px-4 py-2 rounded-full border border-white/15 text-[13px] font-bold hover:bg-white/5">
                {copied ? tL(lang, "Copiada", "Copied") : tL(lang, "Copiar", "Copy")}
              </button>
            </div>
          </section>
        )}

        {state && keysOk && (
          <section className={card} aria-labelledby="state-title">
            <h2 id="state-title" className="font-display text-lg font-bold">{tL(lang, "Estado", "Status")}</h2>
            {active ? (
              <p className="mt-2 text-emerald-300 font-bold">
                ✅ {tL(lang, "Activo", "Active")}
                {s?.merchantName ? <span className="font-normal text-white/60"> · {s.merchantName}</span> : null}
              </p>
            ) : (
              <p className="mt-2 text-white/60 text-sm">
                {s?.enabled && !sameEnv
                  ? tL(lang, "Cambiaron las llaves (de prueba a reales o al revés). Vuelve a activarlo.", "The keys changed (from test to live or the other way). Activate it again.")
                  : tL(lang, "Todavía no está activo.", "Not active yet.")}
              </p>
            )}

            <label className="block mt-5 text-[13px] text-white/70" htmlFor="rate">
              {tL(lang, "Pesos por dólar", "Pesos per dollar")}
            </label>
            <input
              id="rate"
              inputMode="numeric"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className="mt-1 w-40 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
            />
            {rateNumber > 0 && (
              <p className="mt-2 text-[13px] text-white/55">
                {tL(lang, "MarketPredator (US$29) quedaría en {p}.", "MarketPredator (US$29) would be {p}.").replace("{p}", formatCop(copFromUsd(29, rateNumber)))}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              {active ? (
                <>
                  <button type="button" onClick={() => post("rate")} disabled={!!busy} className="px-5 py-2.5 rounded-full bg-white text-black text-sm font-bold disabled:opacity-50">
                    {busy === "rate" ? tL(lang, "Guardando…", "Saving…") : tL(lang, "Guardar pesos por dólar", "Save pesos per dollar")}
                  </button>
                  <button type="button" onClick={() => post("disable")} disabled={!!busy} className="px-5 py-2.5 rounded-full border border-white/15 text-sm font-bold hover:bg-white/5 disabled:opacity-50">
                    {busy === "disable" ? tL(lang, "Apagando…", "Turning off…") : tL(lang, "Apagar cobros en pesos", "Turn off payments in pesos")}
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => post("activate")} disabled={!!busy} className="px-5 py-2.5 rounded-full bg-white text-black text-sm font-bold disabled:opacity-50">
                  {busy === "activate" ? tL(lang, "Comprobando con Wompi…", "Checking with Wompi…") : tL(lang, "Activar cobros en pesos", "Activate payments in pesos")}
                </button>
              )}
            </div>
          </section>
        )}

        {msg && (
          <p className={`text-sm font-bold ${msg.ok ? "text-emerald-300" : "text-red-300"}`} role="status">
            {msg.text}
          </p>
        )}
      </div>
    </main>
  );
}
