"use client";

import { useEffect, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";
import { COUNTRY_CENTROIDS } from "@/lib/radar";
import { useTenant } from "@/context/TenantContext";
import { MASTER_TENANT_ID } from "@/lib/tenant-constants";

/**
 * 🟢 Nodos conectados: cuántas personas tienen Umbral abierto ahora mismo (presencia en tiempo
 * real, una conexión por pestaña). La cintilla muestra el número y los mapas los dibujan.
 * Cada marca blanca cuenta solo a los suyos (su propio canal).
 *
 * Ubicación: los mapas piden el país del visitante a ipapi.co (como en el diseño original) y lo
 * comparten como el centro de su país, nunca su ciudad ni sus coordenadas exactas.
 */

export type OnlineNode = { cc?: string; lat?: number; lng?: number };

const CHANNEL = "umbral_presence";
const COUNTRY_KEY = "umbral_node_cc";

let channel: RealtimeChannel | null = null;
let subscribed = false;
let nodes: OnlineNode[] = [];
let me: OnlineNode = {};
let locating: Promise<void> | null = null;
const listeners = new Set<(n: OnlineNode[]) => void>();

function newKey(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

function emit() {
  for (const fn of listeners) fn(nodes);
}

function track() {
  if (!channel || !subscribed) return;
  channel.track({ online_at: new Date().toISOString(), ...me }).catch(() => {});
}

function ensureChannel(name: string) {
  if (channel || typeof window === "undefined") return;
  channel = supabase.channel(name, { config: { presence: { key: newKey() } } });
  channel
    .on("presence", { event: "sync" }, () => {
      const state = channel?.presenceState() || {};
      nodes = Object.values(state).map((metas: any) => {
        const m = Array.isArray(metas) ? metas[metas.length - 1] : metas;
        return { cc: m?.cc, lat: m?.lat, lng: m?.lng } as OnlineNode;
      });
      emit();
    })
    .subscribe((status) => {
      subscribed = status === "SUBSCRIBED";
      if (subscribed) track();
    });
}

/** País del visitante → centro de su país. Se pregunta una vez por sesión. */
function locate(): Promise<void> {
  if (locating) return locating;
  locating = (async () => {
    let cc = "";
    try {
      cc = sessionStorage.getItem(COUNTRY_KEY) || "";
    } catch {
      /* sin almacenamiento: se pregunta igual */
    }
    if (!cc) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4000);
        const res = await fetch("https://ipapi.co/country/", { signal: ctrl.signal });
        clearTimeout(timer);
        const text = (await res.text()).trim().toUpperCase();
        if (/^[A-Z]{2}$/.test(text)) cc = text;
      } catch {
        /* sin país: el nodo cuenta, pero no se dibuja */
      }
      try {
        if (cc) sessionStorage.setItem(COUNTRY_KEY, cc);
      } catch {
        /* nada */
      }
    }
    const center = COUNTRY_CENTROIDS[cc];
    if (center) {
      me = { cc, lat: center[0], lng: center[1] };
      track();
    }
  })();
  return locating;
}

/** Nodos conectados ahora. Con `locate`, este visitante también aparece en el mapa. */
export function useOnlineNodes(opts: { locate?: boolean } = {}): OnlineNode[] {
  const tenant = useTenant();
  const name = !tenant || tenant.id === MASTER_TENANT_ID ? CHANNEL : `${CHANNEL}:${tenant.id}`;
  const [list, setList] = useState<OnlineNode[]>(nodes);
  useEffect(() => {
    ensureChannel(name);
    listeners.add(setList);
    setList(nodes);
    if (opts.locate) locate();
    return () => {
      listeners.delete(setList);
    };
  }, [opts.locate, name]);
  return list;
}
