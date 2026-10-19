"use client";

import { useCallback, useEffect, useState } from "react";
import { Fingerprint, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { tL } from "@/lib/languages";
import {
  dismissPasskeyOffer,
  passkeyErrorMessage,
  passkeysAvailable,
  registerThisDevice,
} from "@/lib/passkeys";

type PasskeyItem = {
  id: string;
  friendly_name?: string;
  created_at: string;
  last_used_at?: string;
};

type Notice = { tone: "ok" | "warn"; text: string } | null;

const DATE_LOCALE: Record<string, string> = {
  es: "es",
  en: "en",
  pt: "pt-BR",
  de: "de-DE",
  ru: "ru-RU",
  fr: "fr-FR",
};

function formatDate(iso: string, lang: string) {
  try {
    return new Date(iso).toLocaleDateString(DATE_LOCALE[lang] || "en", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function NoticeLine({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p
      role="status"
      className={`mt-4 text-[13px] leading-relaxed ${
        notice.tone === "ok" ? "text-emerald-300" : "text-amber-300"
      }`}
    >
      {notice.text}
    </p>
  );
}

/**
 * Gestor de "Huella o Face ID" para un usuario con la sesión completa (2FA hecho).
 * No pinta nada si las passkeys no están disponibles (ver lib/passkeys.ts).
 */
export default function PasskeyManager({ lang }: { lang: string }) {
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<PasskeyItem[]>([]);
  const [trustedIds, setTrustedIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  // Para agregar un dispositivo desde una sesión abierta con huella se confirma el código una vez.
  const [stepUp, setStepUp] = useState(false);
  const [code, setCode] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.auth.passkey.list();
    if (!error && Array.isArray(data)) setItems(data as PasskeyItem[]);
    try {
      const { data: trusted } = await supabase.from("trusted_passkeys").select("passkey_id");
      if (Array.isArray(trusted)) {
        setTrustedIds(new Set(trusted.map((t: { passkey_id: string }) => t.passkey_id)));
      }
    } catch {}
  }, []);

  useEffect(() => {
    let alive = true;
    passkeysAvailable().then((ok) => {
      if (!alive) return;
      setReady(ok);
      if (ok) load();
    });
    return () => {
      alive = false;
    };
  }, [load]);

  if (!ready) return null;

  const activate = async () => {
    setNotice(null);
    // Solo una sesión con el código validado (aal2) puede dejar la huella como confiable.
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== "aal2") {
      setStepUp(true);
      return;
    }
    setBusy(true);
    const result = await registerThisDevice(lang);
    setNotice({ tone: result.ok && result.trusted ? "ok" : "warn", text: result.message });
    if (result.ok) await load();
    setBusy(false);
  };

  const confirmCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const factor = factors?.totp?.[0];
      if (!factor) throw new Error("sin 2FA");
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
      if (error) throw error;
      setStepUp(false);
      setCode("");
      // El navegador solo abre la huella con un toque del usuario: se pide tocar de nuevo.
      setNotice({
        tone: "ok",
        text: tL(
          lang,
          "Código correcto. Ahora toca «Activar en este dispositivo».",
          "Code verified. Now tap “Turn on for this device”.",
        ),
      });
    } catch {
      setNotice({
        tone: "warn",
        text: tL(lang, "Código incorrecto o vencido. Inténtalo otra vez.", "Wrong or expired code. Please try again."),
      });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (passkeyId: string) => {
    setBusy(true);
    setNotice(null);
    const { error } = await supabase.auth.passkey.delete({ passkeyId });
    if (error) {
      setNotice({ tone: "warn", text: passkeyErrorMessage(error, lang, "register") });
    } else {
      setNotice({
        tone: "ok",
        text: tL(lang, "Dispositivo quitado.", "Device removed."),
      });
      await load();
    }
    setConfirmId(null);
    setBusy(false);
  };

  return (
    <section
      aria-labelledby="passkey-title"
      className="mt-10 pt-8 border-t border-white/5 text-left"
    >
      <div className="flex items-start gap-4">
        <div className="h-11 w-11 shrink-0 rounded-2xl bg-blue-600/10 border border-blue-500/30 flex items-center justify-center">
          <Fingerprint className="h-5 w-5 text-blue-400" aria-hidden />
        </div>
        <div>
          <h2 id="passkey-title" className="text-white font-black text-sm">
            {tL(lang, "Huella o Face ID", "Fingerprint or Face ID")}
          </h2>
          <p className="text-gray-400 text-[13px] leading-relaxed mt-1">
            {tL(
              lang,
              "Entra con un toque, sin contraseña y sin código. Sirve tu huella, Face ID, patrón o PIN.",
              "Sign in with one touch, no password and no code. Works with fingerprint, Face ID, pattern or PIN.",
            )}
          </p>
        </div>
      </div>

      {items.length > 0 && (
        <ul className="mt-5 space-y-2">
          {items.map((pk) => (
            <li
              key={pk.id}
              className="flex items-center justify-between gap-3 bg-black/60 border border-white/5 rounded-2xl px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-white text-[13px] font-bold truncate">
                  {pk.friendly_name || tL(lang, "Llave de acceso", "Passkey")}
                </p>
                <p className="text-gray-500 text-[11px]">
                  {tL(lang, "Activada el", "Added on")} {formatDate(pk.created_at, lang)}
                  {!trustedIds.has(pk.id) && (
                    <span className="text-amber-300/90">
                      {" · "}
                      {tL(lang, "pide código al entrar", "asks for the code at sign-in")}
                    </span>
                  )}
                </p>
              </div>
              {confirmId === pk.id ? (
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove(pk.id)}
                    className="text-[12px] font-bold text-red-400 hover:text-red-300 disabled:opacity-40"
                  >
                    {tL(lang, "Sí, quitar", "Yes, remove")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmId(null)}
                    className="text-[12px] text-gray-500 hover:text-white"
                  >
                    {tL(lang, "Cancelar", "Cancel")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmId(pk.id)}
                  aria-label={tL(lang, "Quitar este dispositivo", "Remove this device")}
                  className="shrink-0 p-2 rounded-xl text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {stepUp ? (
        <form onSubmit={confirmCode} className="mt-5 space-y-3">
          <p className="text-gray-300 text-[13px] leading-relaxed">
            {tL(
              lang,
              "Para activar un dispositivo nuevo, confirma una vez con el código de 6 dígitos de tu app de autenticación.",
              "To turn on a new device, confirm once with the 6-digit code from your authenticator app.",
            )}
          </p>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            aria-label={tL(lang, "Código de 6 dígitos", "6-digit code")}
            placeholder="000000"
            className="w-full bg-black border border-white/10 p-4 rounded-2xl outline-none focus:border-blue-500/60 text-white text-center text-2xl tracking-[0.3em] font-mono placeholder:text-gray-800"
          />
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busy || code.length !== 6}
              className="flex-1 bg-blue-600 text-white font-black py-4 rounded-2xl hover:bg-blue-500 transition-all disabled:opacity-40 uppercase text-[10px] tracking-[0.3em]"
            >
              {busy ? "..." : tL(lang, "Confirmar", "Confirm")}
            </button>
            <button
              type="button"
              onClick={() => {
                setStepUp(false);
                setCode("");
              }}
              className="px-4 py-4 text-[12px] text-gray-500 hover:text-white"
            >
              {tL(lang, "Cancelar", "Cancel")}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={activate}
          disabled={busy}
          className="mt-5 w-full flex items-center justify-center gap-3 border border-blue-500/30 bg-blue-600/10 hover:bg-blue-600/20 text-blue-200 font-black py-4 rounded-2xl uppercase text-[10px] tracking-[0.3em] transition-all disabled:opacity-40"
        >
          <Fingerprint className="h-4 w-4" aria-hidden />
          {busy
            ? "..."
            : items.length > 0
              ? tL(lang, "Agregar este dispositivo", "Add this device")
              : tL(lang, "Activar en este dispositivo", "Turn on for this device")}
        </button>
      )}
      <NoticeLine notice={notice} />
    </section>
  );
}

/**
 * Oferta de una sola pantalla, justo después de la verificación en dos pasos.
 * "Ahora no" la apaga para este navegador.
 */
export function PasskeyOffer({ lang, onDone }: { lang: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const activate = async () => {
    setBusy(true);
    setNotice(null);
    const result = await registerThisDevice(lang);
    setBusy(false);
    setNotice({ tone: result.ok && result.trusted ? "ok" : "warn", text: result.message });
    if (result.ok) {
      setDone(true);
      setTimeout(onDone, result.trusted ? 1800 : 4000);
    }
  };

  const skip = () => {
    dismissPasskeyOffer();
    onDone();
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#050505] flex flex-col items-center justify-center p-8 animate-in fade-in duration-500">
      <div className="max-w-sm w-full bg-[#0a0a0a] border border-blue-500/20 p-10 rounded-[50px] text-center shadow-[0_0_100px_rgba(37,99,235,0.08)]">
        <div className="mx-auto h-16 w-16 rounded-[22px] bg-blue-600/15 border border-blue-500/40 flex items-center justify-center mb-6">
          <Fingerprint className="h-8 w-8 text-blue-400" aria-hidden />
        </div>
        <h2 className="text-2xl font-black text-white uppercase italic tracking-tighter">
          {tL(lang, "¿Sin código la próxima vez?", "No code next time?")}
        </h2>
        <p className="text-gray-400 text-[13px] leading-relaxed mt-4">
          {tL(
            lang,
            "Activa tu huella, Face ID, patrón o PIN y la próxima vez entrarás con un toque: sin contraseña y sin código.",
            "Turn on fingerprint, Face ID, pattern or PIN and next time you'll sign in with one touch: no password and no code.",
          )}
        </p>
        <button
          type="button"
          onClick={activate}
          disabled={busy || done}
          className="mt-8 w-full flex items-center justify-center gap-3 bg-blue-600 text-white font-black py-5 rounded-2xl hover:bg-blue-500 transition-all disabled:opacity-40 uppercase text-[10px] tracking-[0.3em]"
        >
          <Fingerprint className="h-4 w-4" aria-hidden />
          {busy ? "..." : tL(lang, "Activar huella o Face ID", "Turn on fingerprint or Face ID")}
        </button>
        {!done && (
          <button
            type="button"
            onClick={skip}
            disabled={busy}
            className="mt-5 text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 hover:text-white transition-colors disabled:opacity-40"
          >
            {tL(lang, "Ahora no", "Not now")}
          </button>
        )}
        <NoticeLine notice={notice} />
      </div>
    </div>
  );
}
