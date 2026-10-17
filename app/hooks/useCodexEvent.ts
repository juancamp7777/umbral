"use client";

// 🛰️ Hook para que CUALQUIER botón de Umbral le hable al Codex
export const useCodexEvent = () => {
  const dispatchEvent = (message: string, isAlert: boolean = false) => {
    if (typeof window !== "undefined") {
      const event = new CustomEvent("codex_live_event", {
        detail: { message, isAlert },
      });
      window.dispatchEvent(event);
    }
  };

  return { dispatchEvent };
};
