/**
 * Entrar con huella / Face ID (passkeys de Supabase Auth).
 *
 * El botón y el gestor SOLO se muestran si las tres cosas son ciertas:
 *   1. el navegador soporta WebAuthn,
 *   2. estamos en el dominio principal (las passkeys quedan atadas a umbral.network;
 *      los subdominios white-label no están en la lista de orígenes permitidos),
 *   3. Supabase tiene passkeys ENCENDIDAS (GET /auth/v1/settings -> passkeys_enabled).
 * Mientras el interruptor esté apagado en Supabase, nada de esto se ve y el login
 * funciona exactamente igual que antes.
 */

import { supabase } from "./supabaseClient";
import { tL } from "./languages";

const PASSKEY_HOSTS = ["umbral.network", "www.umbral.network"];
const OFFER_DISMISSED_KEY = "umbral_passkey_offer_dismissed";

let availability: Promise<boolean> | null = null;

export function passkeysAvailable(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (!availability) {
    availability = (async () => {
      try {
        if (!window.PublicKeyCredential) return false;
        if (!PASSKEY_HOSTS.includes(window.location.hostname)) return false;
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,
          { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string } },
        );
        if (!res.ok) return false;
        const settings = await res.json();
        return settings?.passkeys_enabled === true;
      } catch {
        return false;
      }
    })();
  }
  return availability;
}

/** Nombre legible del dispositivo, para la lista de passkeys ("iPhone", "Mac"...). */
export function deviceLabel(): string {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent || "";
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";
  if (/Android/i.test(ua)) return "Android";
  if (/Macintosh|Mac OS X/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows";
  if (/CrOS/i.test(ua)) return "Chromebook";
  if (/Linux/i.test(ua)) return "Linux";
  return "";
}

/** El usuario cerró el aviso del sistema, se agotó el tiempo o no eligió ninguna llave. */
function isCancelled(error: any): boolean {
  const name = error?.name || error?.cause?.name || "";
  return (
    name === "NotAllowedError" ||
    name === "AbortError" ||
    error?.code === "ERROR_CEREMONY_ABORTED"
  );
}

export function passkeyErrorMessage(
  error: any,
  lang: string,
  context: "signin" | "register",
): string {
  const code = error?.code || "";
  if (isCancelled(error)) {
    return context === "signin"
      ? tL(
          lang,
          "No se completó. Si todavía no activaste la huella o Face ID en este dispositivo, entra con tu correo y contraseña y actívala desde tu sesión.",
          "It didn't go through. If you haven't turned on fingerprint or Face ID on this device yet, sign in with your email and password and turn it on from your session.",
        )
      : tL(
          lang,
          "No se completó la activación. Puedes intentarlo otra vez cuando quieras.",
          "Setup wasn't completed. You can try again whenever you like.",
        );
  }
  if (code === "passkey_disabled") {
    return tL(
      lang,
      "El acceso con huella o Face ID no está disponible en este momento.",
      "Fingerprint and Face ID sign-in isn't available right now.",
    );
  }
  if (code === "webauthn_credential_exists" || code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
    return tL(
      lang,
      "Este dispositivo ya tiene la huella o Face ID activada.",
      "This device already has fingerprint or Face ID turned on.",
    );
  }
  if (code === "too_many_passkeys") {
    return tL(
      lang,
      "Llegaste al máximo de dispositivos. Quita uno para agregar otro.",
      "You've reached the device limit. Remove one to add another.",
    );
  }
  if (code === "webauthn_credential_not_found") {
    return tL(
      lang,
      "Esa llave ya no está vinculada a ninguna cuenta. Entra con tu correo y contraseña y actívala de nuevo.",
      "That passkey is no longer linked to an account. Sign in with your email and password and turn it on again.",
    );
  }
  if (code === "webauthn_challenge_expired" || code === "webauthn_challenge_not_found") {
    return tL(lang, "La solicitud expiró. Inténtalo otra vez.", "The request expired. Please try again.");
  }
  return context === "signin"
    ? tL(
        lang,
        "No pudimos verificar tu huella o Face ID. Inténtalo otra vez o entra con tu correo y contraseña.",
        "We couldn't verify your fingerprint or Face ID. Try again or sign in with your email and password.",
      )
    : tL(
        lang,
        "No pudimos activar la huella o Face ID. Inténtalo otra vez.",
        "We couldn't turn on fingerprint or Face ID. Please try again.",
      );
}

/** Registra una passkey en este dispositivo y le pone un nombre legible ("iPhone", "Mac"...). */
export async function registerThisDevice(
  lang: string,
): Promise<{ ok: boolean; message: string }> {
  try {
    const { data, error } = await supabase.auth.registerPasskey();
    if (error || !data) {
      return { ok: false, message: passkeyErrorMessage(error, lang, "register") };
    }
    const label = deviceLabel();
    if (label && !data.friendly_name && data.id) {
      try {
        await supabase.auth.passkey.update({ passkeyId: data.id, friendlyName: label });
      } catch {}
    }
    return {
      ok: true,
      message: tL(
        lang,
        "Listo. La próxima vez toca «Entrar con huella o Face ID».",
        "Done. Next time, tap “Sign in with fingerprint or Face ID”.",
      ),
    };
  } catch (e) {
    return { ok: false, message: passkeyErrorMessage(e, lang, "register") };
  }
}

/**
 * ¿Ofrecemos activar huella / Face ID justo después de la verificación en dos pasos?
 * Solo si está disponible, el usuario no tiene ninguna todavía y no dijo "Ahora no".
 */
export async function shouldOfferPasskey(): Promise<boolean> {
  try {
    if (!(await passkeysAvailable())) return false;
    try {
      if (localStorage.getItem(OFFER_DISMISSED_KEY) === "1") return false;
    } catch {}
    const { data, error } = await supabase.auth.passkey.list();
    if (error || !Array.isArray(data)) return false;
    return data.length === 0;
  } catch {
    return false;
  }
}

export function dismissPasskeyOffer() {
  try {
    localStorage.setItem(OFFER_DISMISSED_KEY, "1");
  } catch {}
}
