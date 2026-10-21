"use client";
import { useSyncExternalStore } from "react";

/**
 * ¿Qué chat de UBRL se muestra? Por defecto, el soporte de Umbral.
 * La página de una comunidad registra su comunidad mientras está abierta, y el botón global se oculta
 * para que no haya dos burbujas.
 */
let communityScoped = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function claimCommunityChat() {
  communityScoped++;
  emit();
  return () => {
    communityScoped = Math.max(0, communityScoped - 1);
    emit();
  };
}

export function useCommunityChatActive() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => communityScoped > 0,
    () => false,
  );
}
