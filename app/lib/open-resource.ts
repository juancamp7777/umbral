"use client";
import { toast } from "sonner";
import { tL } from "@/lib/languages";
import { authJsonHeaders } from "@/lib/auth-fetch";

/**
 * Abre un recurso de la Bóveda: el servidor comprueba el acceso y recién ahí entrega el enlace.
 * La pestaña se abre antes de esperar la respuesta para que el navegador no la bloquee.
 */
export async function openResource(resourceId: string, lang: string): Promise<boolean> {
  const win = typeof window !== "undefined" ? window.open("about:blank", "_blank") : null;
  try {
    const res = await fetch("/api/vault/access", {
      method: "POST",
      headers: await authJsonHeaders(),
      body: JSON.stringify({ resourceId }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && typeof data?.url === "string") {
      if (win) {
        win.opener = null;
        win.location.href = data.url;
      } else {
        window.location.href = data.url;
      }
      return true;
    }
    win?.close();
    if (res.status === 401) toast.error(tL(lang, "Inicia sesión para abrir este recurso.", "Sign in to open this resource."));
    else if (res.status === 403) toast.error(tL(lang, "Todavía no tienes acceso a este recurso.", "You don't have access to this resource yet."));
    else toast.error(tL(lang, "No se pudo abrir el recurso. Inténtalo de nuevo.", "The resource couldn't be opened. Try again."));
    return false;
  } catch {
    win?.close();
    toast.error(tL(lang, "No se pudo abrir el recurso. Inténtalo de nuevo.", "The resource couldn't be opened. Try again."));
    return false;
  }
}
