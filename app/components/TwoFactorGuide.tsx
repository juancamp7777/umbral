"use client";

/**
 * Ayuda en lenguaje simple para la verificación en dos pasos (/verify-mfa),
 * pensada para quien nunca usó una app de autenticación.
 */

import { useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { tL } from "@/lib/languages";

type GuideMode = "setup" | "verify" | "recovery";

export default function TwoFactorGuide({
  lang,
  mode,
  defaultOpen = false,
  className = "mt-8",
}: {
  lang: string;
  mode: GuideMode;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  const title =
    mode === "setup"
      ? tL(lang, "Cómo activarla, paso a paso", "How to set it up, step by step")
      : mode === "verify"
        ? tL(lang, "¿Dónde encuentro el código?", "Where do I find the code?")
        : tL(lang, "¿Qué es una llave de emergencia?", "What's an emergency key?");

  const steps =
    mode === "setup"
      ? [
          tL(
            lang,
            "Instala en tu celular una app de autenticación gratuita: Google Authenticator, Microsoft Authenticator o Authy. Están en App Store y Google Play.",
            "Install a free authenticator app on your phone: Google Authenticator, Microsoft Authenticator or Authy. They're on the App Store and Google Play.",
          ),
          tL(
            lang,
            "Abre la app, toca el botón + y elige «Escanear código QR».",
            "Open the app, tap the + button and choose “Scan QR code”.",
          ),
          tL(
            lang,
            "Apunta la cámara al código de esta pantalla. En la app aparecerá «Umbral Security» con un número de 6 dígitos.",
            "Point the camera at the code on this screen. “Umbral Security” will appear in the app with a 6-digit number.",
          ),
          tL(
            lang,
            "Escribe ese número aquí abajo y toca «Validar código». Cambia cada 30 segundos: si está por cambiar, espera el siguiente.",
            "Type that number below and tap “Verify code”. It changes every 30 seconds: if it's about to change, wait for the next one.",
          ),
        ]
      : mode === "verify"
        ? [
            tL(
              lang,
              "Abre en tu celular la app de autenticación que usaste al activar la verificación (Google Authenticator, Microsoft Authenticator o Authy).",
              "On your phone, open the authenticator app you used when you turned on verification (Google Authenticator, Microsoft Authenticator or Authy).",
            ),
            tL(
              lang,
              "Busca «Umbral Security». Verás un número de 6 dígitos.",
              "Look for “Umbral Security”. You'll see a 6-digit number.",
            ),
            tL(
              lang,
              "Escríbelo aquí y toca «Validar código». Cambia cada 30 segundos: si está por cambiar, espera el siguiente.",
              "Type it here and tap “Verify code”. It changes every 30 seconds: if it's about to change, wait for the next one.",
            ),
          ]
        : null;

  const note =
    mode === "setup"
      ? tL(
          lang,
          "Al terminar te daremos llaves de emergencia. Guárdalas en un lugar seguro: sirven para entrar si pierdes el celular.",
          "When you finish, we'll give you emergency keys. Keep them somewhere safe: they let you in if you lose your phone.",
        )
      : mode === "verify"
        ? tL(
            lang,
            "¿Ya no tienes ese celular? Toca «¿Perdiste tu celular?» y usa una de tus llaves de emergencia.",
            "Don't have that phone anymore? Tap “Lost your phone?” and use one of your emergency keys.",
          )
        : null;

  return (
    <div className={`${className} rounded-3xl border border-white/10 bg-white/[0.02] text-left`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-white rounded-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-500/60"
      >
        <span className="text-[13px] font-bold">{title}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      {open && (
        <div className="px-5 pb-5">
          {steps ? (
            <ol className="space-y-4">
              {steps.map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="h-6 w-6 shrink-0 rounded-full bg-red-600/15 border border-red-500/30 text-red-300 text-[11px] font-black flex items-center justify-center">
                    {i + 1}
                  </span>
                  <p className="text-gray-300 text-[13px] leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-gray-300 text-[13px] leading-relaxed">
              {tL(
                lang,
                "Son los códigos que te dimos al activar la verificación en dos pasos. Tienen la forma UMB-XXXX-XXXX y cada uno sirve una sola vez. Escribe uno aquí para entrar.",
                "They're the codes we gave you when you turned on two-step verification. They look like UMB-XXXX-XXXX and each one works only once. Type one here to sign in.",
              )}
            </p>
          )}
          {note && <p className="mt-4 text-gray-500 text-[12px] leading-relaxed">{note}</p>}
        </div>
      )}
    </div>
  );
}

/**
 * Para quien no puede escanear el QR (por ejemplo, porque abrió Umbral desde el
 * mismo celular): botón que abre la app directamente y la clave para escribirla a mano.
 */
export function TotpManualEntry({
  lang,
  secret,
  uri,
}: {
  lang: string;
  secret: string;
  uri?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const isPhone =
    typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const grouped = secret.replace(/(.{4})/g, "$1 ").trim();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="mt-6 w-full text-center space-y-3">
      {isPhone && uri && (
        <a
          href={uri}
          className="block w-full border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] text-white text-[13px] font-bold py-4 rounded-2xl transition-colors"
        >
          {tL(lang, "¿Estás en el celular? Abre la app directamente", "On your phone? Open the app directly")}
        </a>
      )}
      <p className="text-gray-500 text-[12px] leading-relaxed">
        {tL(lang, "¿No puedes escanear? Escribe esta clave en la app:", "Can't scan? Enter this key in the app:")}
      </p>
      <div className="flex items-center justify-center gap-2">
        <code className="font-mono text-[13px] text-gray-200 bg-black border border-white/10 rounded-xl px-3 py-2 break-all select-all">
          {grouped}
        </code>
        <button
          type="button"
          onClick={copy}
          aria-label={tL(lang, "Copiar clave", "Copy key")}
          className="shrink-0 p-2.5 rounded-xl border border-white/10 text-gray-400 hover:text-white hover:border-white/30 transition-colors"
        >
          {copied ? (
            <Check className="h-4 w-4 text-emerald-400" aria-hidden />
          ) : (
            <Copy className="h-4 w-4" aria-hidden />
          )}
        </button>
      </div>
      {copied && (
        <p role="status" className="text-emerald-300 text-[12px]">
          {tL(lang, "Clave copiada", "Key copied")}
        </p>
      )}
    </div>
  );
}
