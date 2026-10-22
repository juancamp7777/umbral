"use client";

import { useCallback, useEffect, useState } from "react";
import { tL } from "@/lib/languages";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import { authJsonHeaders } from "@/lib/auth-fetch";

/**
 * 🪙 Activar los cobros con cripto (solo el admin).
 * Revisa las llaves de Helio, deja elegir la billetera donde se recibe y, con un botón, crea el
 * enlace de cobro de Umbral, prueba un cobro de US$1 (sin cobrarlo) y deja todo activo.
 * Desde ese momento aparece "Pagar con cripto" en MarketPredator, créditos de IA, marca blanca
 * y comisión.
 */

type Wallet = { id: string; name: string | null; address: string; engine: string; category: string | null };
type State = {
  keys: { public: boolean; secret: boolean };
  settings: { enabled: boolean; walletAddress: string | null; chain: string | null; currency: string | null; webhook: boolean; testedAt: string | null };
};

export default function AdminCryptoPage() {
  const { isAdmin, isLoading } = useAuth();
  const { lang } = useLang();
  const [state, setState] = useState<State | null>(null);
  const [wallets, setWallets] = useState<Wallet[] | null>(null);
  const [walletId, setWalletId] = useState("");
  const [busy, setBusy] = useState<"" | "wallets" | "activate" | "disable">("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const errorText = useCallback(
    (code: string, detail?: string) => {
      const d = detail ? ` (${detail})` : "";
      const map: Record<string, string> = {
        FALTAN_LLAVES: tL(lang, "Faltan las llaves de Helio en Vercel (HELIO_API_KEY y HELIO_API_SECRET).", "The Helio keys are missing in Vercel (HELIO_API_KEY and HELIO_API_SECRET)."),
        LLAVES_RECHAZADAS: tL(lang, "Helio rechazó las llaves. Revisa que HELIO_API_KEY sea la pública y HELIO_API_SECRET la secreta.", "Helio rejected the keys. Check that HELIO_API_KEY is the public one and HELIO_API_SECRET the secret one."),
        HELIO_NO_RESPONDE: tL(lang, "Helio no respondió. Inténtalo en un momento.", "Helio didn't respond. Try again in a moment."),
        ELIGE_BILLETERA: tL(lang, "Elige la billetera donde quieres recibir.", "Choose the wallet where you want to receive."),
        SIN_MONEDA_PARA_ESA_BILLETERA: tL(lang, "Esa billetera no puede recibir USDC ni USDT. Elige otra.", "That wallet can't receive USDC or USDT. Choose another one."),
        NO_SE_CREO_EL_ENLACE: tL(lang, "Helio no creó el enlace de cobro.", "Helio didn't create the payment link.") + d,
        PRUEBA_FALLO: tL(lang, "Helio no aceptó el cobro de prueba.", "Helio didn't accept the test payment.") + d,
        MONTO_NO_COINCIDE: tL(lang, "Helio no tomó bien el monto de prueba, así que no se activó.", "Helio didn't take the test amount correctly, so it wasn't activated.") + d,
        SOLO_ADMIN: tL(lang, "Solo el administrador puede hacer esto.", "Only the administrator can do this."),
      };
      return map[code] || tL(lang, "Algo falló. Inténtalo de nuevo.", "Something failed. Try again.");
    },
    [lang],
  );

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/crypto", { headers: await authJsonHeaders(), cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    if (res.ok) setState(d as State);
    else setMsg({ ok: false, text: errorText(d?.error || "") });
  }, [errorText]);

  useEffect(() => {
    if (!isLoading && isAdmin) load();
  }, [isLoading, isAdmin, load]);

  const post = async (action: string, extra: Record<string, unknown> = {}) => {
    const res = await fetch("/api/admin/crypto", { method: "POST", headers: await authJsonHeaders(), body: JSON.stringify({ action, ...extra }) });
    const d = await res.json().catch(() => ({}));
    return { ok: res.ok, d };
  };

  const showWallets = async () => {
    setBusy("wallets");
    setMsg(null);
    const { ok, d } = await post("wallets");
    setBusy("");
    if (!ok) return setMsg({ ok: false, text: errorText(d?.error || "", d?.detail) });
    setWallets(d.wallets || []);
    if ((d.wallets || []).length === 1) setWalletId(d.wallets[0].id);
  };

  const activate = async () => {
    setBusy("activate");
    setMsg(null);
    const { ok, d } = await post("activate", { walletId });
    setBusy("");
    if (!ok) return setMsg({ ok: false, text: errorText(d?.error || "", d?.detail) });
    setMsg({ ok: true, text: tL(lang, "Listo: los cobros con cripto quedaron activos.", "Done: crypto payments are now active.") });
    load();
  };

  const disable = async () => {
    setBusy("disable");
    setMsg(null);
    const { ok, d } = await post("disable");
    setBusy("");
    if (!ok) return setMsg({ ok: false, text: errorText(d?.error || "") });
    setMsg({ ok: true, text: tL(lang, "Cobros con cripto apagados. El botón ya no se muestra.", "Crypto payments turned off. The button is no longer shown.") });
    load();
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
  const keysOk = !!state?.keys.public && !!state?.keys.secret;
  const s = state?.settings;

  return (
    <main className="min-h-screen pt-24 pb-20 px-4 text-white">
      <div className="max-w-2xl mx-auto space-y-6">
        <header>
          <h1 className="font-display text-3xl font-bold">{tL(lang, "Cobros con cripto", "Crypto payments")}</h1>
          <p className="text-white/55 mt-1">
            {tL(
              lang,
              "Para que tus clientes paguen MarketPredator, créditos de IA, la marca blanca y la comisión con USDC u otras monedas (Helio las cambia solo).",
              "So your clients can pay MarketPredator, AI credits, the white label and the fee with USDC or other coins (Helio converts them).",
            )}
          </p>
        </header>

        <section className={card} aria-labelledby="keys-title">
          <h2 id="keys-title" className="font-display text-lg font-bold">{tL(lang, "Llaves de Helio", "Helio keys")}</h2>
          {!state ? (
            <p className="text-white/40 text-sm mt-2">{tL(lang, "Revisando…", "Checking…")}</p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-sm">
              <li>{state.keys.public ? "✅" : "❌"} {tL(lang, "Llave pública (HELIO_API_KEY)", "Public key (HELIO_API_KEY)")}</li>
              <li>{state.keys.secret ? "✅" : "❌"} {tL(lang, "Llave secreta (HELIO_API_SECRET)", "Secret key (HELIO_API_SECRET)")}</li>
            </ul>
          )}
          {state && !keysOk && (
            <p className="mt-3 text-[13px] text-amber-200">
              {tL(lang, "Ponlas en Vercel (Settings → Environment Variables, Production) y vuelve a publicar. Te guío paso a paso en el chat.", "Add them in Vercel (Settings → Environment Variables, Production) and redeploy. I'll guide you step by step in the chat.")}
            </p>
          )}
        </section>

        {state && keysOk && (
          <section className={card} aria-labelledby="state-title">
            <h2 id="state-title" className="font-display text-lg font-bold">{tL(lang, "Estado", "Status")}</h2>
            {s?.enabled ? (
              <>
                <p className="mt-2 text-emerald-300 font-bold">✅ {tL(lang, "Activo", "Active")}</p>
                <ul className="mt-2 space-y-1 text-sm text-white/70">
                  <li>
                    {tL(lang, "Se recibe en {c} ({n}) en la billetera {w}.", "You receive {c} ({n}) in wallet {w}.")
                      .replace("{c}", s.currency || "USDC")
                      .replace("{n}", s.chain || "—")
                      .replace("{w}", s.walletAddress ? `${s.walletAddress.slice(0, 6)}…${s.walletAddress.slice(-4)}` : "—")}
                  </li>
                  <li>
                    {s.webhook
                      ? tL(lang, "Aviso automático de Helio: activo.", "Helio automatic notice: on.")
                      : tL(lang, "Aviso automático de Helio: no quedó; los pagos se confirman cuando el cliente vuelve a la página.", "Helio automatic notice: not set; payments are confirmed when the client returns to the page.")}
                  </li>
                </ul>
                <button type="button" onClick={disable} disabled={!!busy} className="mt-4 px-5 py-2.5 rounded-full border border-white/15 text-sm font-bold hover:bg-white/5 disabled:opacity-50">
                  {busy === "disable" ? tL(lang, "Apagando…", "Turning off…") : tL(lang, "Apagar cobros con cripto", "Turn off crypto payments")}
                </button>
              </>
            ) : (
              <>
                <p className="mt-2 text-white/60 text-sm">{tL(lang, "Todavía no está activo.", "Not active yet.")}</p>
                {!wallets ? (
                  <button type="button" onClick={showWallets} disabled={!!busy} className="mt-4 px-5 py-2.5 rounded-full bg-white text-black text-sm font-bold disabled:opacity-50">
                    {busy === "wallets" ? tL(lang, "Buscando…", "Searching…") : tL(lang, "Ver mis billeteras de Helio", "See my Helio wallets")}
                  </button>
                ) : wallets.length === 0 ? (
                  <p className="mt-3 text-[13px] text-amber-200">{tL(lang, "Tu cuenta de Helio no tiene billeteras. Conecta una en Helio y vuelve.", "Your Helio account has no wallets. Connect one in Helio and come back.")}</p>
                ) : (
                  <fieldset className="mt-4 space-y-2">
                    <legend className="text-[13px] text-white/60 mb-2">{tL(lang, "¿Dónde quieres recibir?", "Where do you want to receive?")}</legend>
                    {wallets.map((w) => (
                      <label key={w.id} className={`flex items-center gap-3 rounded-2xl border p-3 cursor-pointer ${walletId === w.id ? "border-white/40 bg-white/5" : "border-white/10"}`}>
                        <input type="radio" name="wallet" value={w.id} checked={walletId === w.id} onChange={() => setWalletId(w.id)} />
                        <span className="text-sm">
                          <b>{w.name || w.address}</b> <span className="text-white/50">· {w.engine} · {w.address}</span>
                        </span>
                      </label>
                    ))}
                    <button type="button" onClick={activate} disabled={!!busy || !walletId} className="mt-3 px-5 py-2.5 rounded-full bg-white text-black text-sm font-bold disabled:opacity-50">
                      {busy === "activate" ? tL(lang, "Activando y probando con US$1…", "Activating and testing with US$1…") : tL(lang, "Activar cobros con cripto", "Activate crypto payments")}
                    </button>
                    <p className="text-[12px] text-white/45">{tL(lang, "La prueba de US$1 no cobra nada: se crea y se anula enseguida.", "The US$1 test doesn't charge anything: it's created and cancelled right away.")}</p>
                  </fieldset>
                )}
              </>
            )}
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
