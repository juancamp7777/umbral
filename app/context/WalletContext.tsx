"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "./AuthContext";

/**
 * ⚡ La billetera de energía, una sola para toda la plataforma ("la colmena en simbiosis").
 * Sale de la base de datos (my_wallet) y se actualiza sola cuando la energía cambia en cualquier
 * lado: cada pantalla muestra el mismo número al mismo tiempo.
 *  - energy: lo que se puede gastar.
 *  - xp: toda la energía ganada en la vida (de ahí el nivel; gastar no la baja).
 *  - aiCredits: créditos del Oráculo / IA (se compran aparte).
 */
export type Wallet = {
  energy: number;
  xp: number;
  aiCredits: number;
  loaded: boolean;
  refresh: () => Promise<void>;
};

const EMPTY = { energy: 0, xp: 0, aiCredits: 0 };
const WalletContext = createContext<Wallet | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid: string | null = user?.id || null;
  const [state, setState] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const uidRef = useRef(uid);
  uidRef.current = uid;

  const refresh = useCallback(async () => {
    const me = uidRef.current;
    if (!me) {
      setState(EMPTY);
      setLoaded(true);
      return;
    }
    const { data, error } = await supabase.rpc("my_wallet");
    if (uidRef.current !== me) return; // cambió la sesión mientras tanto
    if (!error && data) {
      setState({
        energy: Number((data as any).energy) || 0,
        xp: Number((data as any).xp) || 0,
        aiCredits: Number((data as any).ai_credits) || 0,
      });
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    setLoaded(false);
    refresh();
    if (!uid) return;

    // En vivo: cualquier cambio en mi saldo (compras, likes recibidos, clases, enfoque…).
    const channel = supabase
      .channel(`wallet-${uid}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "vault", filter: `user_id=eq.${uid}` }, () => {
        refresh();
      })
      .subscribe();

    // Respaldo: al volver a la pestaña y cada 2 minutos.
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(refresh, 120_000);

    return () => {
      supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, [uid, refresh]);

  const value = useMemo<Wallet>(() => ({ ...state, loaded, refresh }), [state, loaded, refresh]);
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): Wallet {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    // Fuera del proveedor (no debería pasar): valores vacíos para no romper la pantalla.
    return { ...EMPTY, loaded: false, refresh: async () => {} };
  }
  return ctx;
}
