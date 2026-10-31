"use client";

/**
 * Si el usuario ya tiene la sesión abierta, /login y /register NO vuelven a mostrar
 * el formulario: muestran "Ya iniciaste sesión" (o el paso que le falta).
 *
 *  - full        -> sesión completa (2FA hecho o huella/Face ID confiable): ir a mi panel +
 *                   huella/Face ID + cerrar sesión
 *  - needs-mfa   -> contraseña OK pero falta el código 2FA de esta sesión
 *  - needs-setup -> sesión abierta sin 2FA configurado todavía
 *  - anon        -> no hay sesión: la página muestra su formulario normal
 */

import { useEffect, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { tL } from "@/lib/languages";
import { useLang } from "@/context/LanguageContext";
import PasskeyManager from "./PasskeyManager";
import { sessionIsMfaEquivalent } from "@/lib/passkeys";

export type ExistingSessionStatus = "checking" | "anon" | "full" | "needs-mfa" | "needs-setup";

/** ¿Hay una sesión de Supabase guardada en este navegador? (lectura local, instantánea) */
function hasStoredSession(): boolean {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || "";
      if (key.startsWith("sb-") && key.endsWith("-auth-token")) return true;
    }
  } catch {}
  return false;
}

export function useExistingSession() {
  // La página también se dibuja en el servidor, que no ve la sesión guardada en este navegador:
  // arranca con el formulario (igual en servidor y navegador) y, antes de pintar, pasa a
  // "revisando" si hay una sesión guardada. Sin sesión guardada, el formulario queda al instante.
  const [status, setStatus] = useState<ExistingSessionStatus>("anon");
  const [email, setEmail] = useState("");

  useLayoutEffect(() => {
    if (hasStoredSession()) setStatus("checking");
  }, []);

  useEffect(() => {
    if (!hasStoredSession()) return;
    let alive = true;
    (async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          if (alive) setStatus("anon");
          return;
        }
        // Confirmamos con el servidor que la sesión sigue viva (no solo la copia local).
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();
        if (error || !user) {
          if (alive) setStatus("anon");
          return;
        }
        const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        let next: ExistingSessionStatus;
        if (aal?.currentLevel === "aal2") next = "full";
        else if (aal?.nextLevel === "aal2")
          // Entró con huella / Face ID confiable: eso ya equivale al código.
          next = (await sessionIsMfaEquivalent()) ? "full" : "needs-mfa";
        else next = "needs-setup";
        if (!alive) return;
        setEmail(user.email || "");
        setStatus(next);
      } catch {
        if (alive) setStatus("anon");
      }
    })();
    return () => {
      alive = false;
    };
    // Solo al montar: después del login del formulario la página navega sola.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { status, setStatus, email };
}

const primaryBtn =
  "mt-8 block w-full bg-blue-600 text-white font-black py-5 rounded-2xl hover:bg-blue-500 transition-all shadow-[0_0_30px_rgba(37,99,235,0.3)] uppercase text-[11px] tracking-[0.3em] text-center";

function Checking() {
  // El indicador aparece solo si la verificación tarda (evita un destello en conexiones rápidas).
  const [visible, setVisible] = useState(false);
  const { lang } = useLang();
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 350);
    return () => clearTimeout(t);
  }, []);
  return (
    <div
      className="min-h-[360px] flex flex-col items-center justify-center gap-5"
      aria-busy="true"
      aria-live="polite"
    >
      {visible && (
        <>
          <span className="h-8 w-8 rounded-full border-2 border-blue-500/25 border-t-blue-500 animate-spin" />
          <span className="text-[13px] text-gray-500">
            {tL(lang, "Revisando tu sesión…", "Checking your session…")}
          </span>
        </>
      )}
    </div>
  );
}

function SignedInContent({
  status,
  email,
  onSignedOut,
}: {
  status: "full" | "needs-mfa" | "needs-setup";
  email: string;
  onSignedOut: () => void;
}) {
  const { lang } = useLang();
  const [leaving, setLeaving] = useState(false);

  const signOut = async () => {
    setLeaving(true);
    try {
      // Solo esta sesión (este navegador); las de otros dispositivos siguen abiertas.
      await supabase.auth.signOut({ scope: "local" });
    } catch {}
    setLeaving(false);
    onSignedOut();
  };

  return (
    <div className="text-center">
      <div className="inline-flex h-16 w-16 rounded-[22px] bg-blue-600 items-center justify-center mb-8 shadow-[0_0_40px_rgba(147,51,234,0.5)]">
        <span className="text-white font-black text-3xl italic">U</span>
      </div>

      {status === "needs-mfa" ? (
        <>
          <h1 className="text-3xl font-black tracking-tighter uppercase italic leading-tight break-words">
            {tL(lang, "Te falta un paso", "One more step")}
          </h1>
          <p className="text-gray-400 text-sm leading-relaxed mt-5">
            {tL(
              lang,
              "Ya iniciaste sesión, pero falta confirmar que eres tú con el código de 6 dígitos de tu app de autenticación.",
              "You're signed in, but you still need to confirm it's you with the 6-digit code from your authenticator app.",
            )}
          </p>
          <Link href="/verify-mfa" className={primaryBtn}>
            {tL(lang, "Completar verificación", "Finish verification")}
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-black tracking-tighter uppercase italic leading-tight break-words">
            {tL(lang, "Ya iniciaste sesión", "You're already signed in")}
          </h1>
          {email && (
            <p className="text-gray-400 text-sm leading-relaxed mt-5">
              {tL(lang, "Entraste como", "Signed in as")}{" "}
              <span className="text-white font-bold break-all">{email}</span>
            </p>
          )}

          {status === "needs-setup" ? (
            <>
              <p className="mt-8 text-left text-amber-200/90 text-[13px] leading-relaxed bg-amber-500/5 border border-amber-500/20 rounded-2xl p-5">
                {tL(
                  lang,
                  "Falta activar la verificación en dos pasos. Protege tu cuenta aunque alguien conozca tu contraseña.",
                  "Two-step verification isn't on yet. It protects your account even if someone knows your password.",
                )}
              </p>
              <Link href="/verify-mfa" className={primaryBtn}>
                {tL(lang, "Activar verificación en dos pasos", "Turn on two-step verification")}
              </Link>
              <Link
                href="/explore"
                className="mt-5 inline-block text-[12px] text-gray-400 hover:text-white underline underline-offset-4 decoration-white/20"
              >
                {tL(lang, "Ahora no, ir a mi panel", "Not now, go to my dashboard")}
              </Link>
            </>
          ) : (
            <>
              <Link href="/explore" className={primaryBtn}>
                {tL(lang, "Ir a mi panel", "Go to my dashboard")}
              </Link>
              <PasskeyManager lang={lang} />
            </>
          )}
        </>
      )}

      <button
        type="button"
        onClick={signOut}
        disabled={leaving}
        className="mt-10 text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 hover:text-white transition-colors disabled:opacity-40"
      >
        {leaving ? "..." : tL(lang, "Cerrar sesión", "Sign out")}
      </button>
    </div>
  );
}

/** Pantalla completa (mismo marco que /login) para "revisando" o "ya iniciaste sesión". */
export function ExistingSessionScreen({
  session,
}: {
  session: ReturnType<typeof useExistingSession>;
}) {
  const { status, email, setStatus } = session;
  return (
    <main className="relative min-h-screen flex items-center justify-center px-6 pt-16 pb-32 overflow-hidden bg-transparent font-sans text-white">
      <div className="absolute top-1/2 left-1/2 -z-10 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[150px] animate-pulse" />
      <div className="w-full max-w-md bg-[#0a0a0a] border border-white/5 p-8 sm:p-12 rounded-[50px] backdrop-blur-3xl shadow-2xl relative">
        {status === "checking" || status === "anon" ? (
          <Checking />
        ) : (
          <SignedInContent status={status} email={email} onSignedOut={() => setStatus("anon")} />
        )}
      </div>
    </main>
  );
}
