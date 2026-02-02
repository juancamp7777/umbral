"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export type UserRole = "user" | "creator";

type AuthContextType = {
  user: any;
  isAuthenticated: boolean;
  isLoading: boolean;
  role: UserRole;
  isCreator: boolean;
  isMember: boolean;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // flags futuras (NO rompen nada hoy)
  const [isCreator, setIsCreator] = useState(false);
  const [isMember, setIsMember] = useState(false);

  // rol derivado (simple y robusto)
  const role: UserRole = isCreator ? "creator" : "user";

  // 🔎 Verificar membresía (premium / acceso)
  async function checkMembership(userId: string) {
    const { data, error } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    setIsMember(!!data && !error);
  }

  // 🔎 Verificar si el usuario es creador
  async function checkCreator(userId: string) {
    const { data } = await supabase
      .from("creators")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    setIsCreator(!!data);
  }

  // 🔄 Cargar sesión inicial + escuchar cambios
  useEffect(() => {
    let ignore = false;

    async function loadSession() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (ignore) return;

      if (user) {
        setUser(user);
        setIsAuthenticated(true);

        // checks en paralelo
        await Promise.all([
          checkMembership(user.id),
          checkCreator(user.id),
        ]);
      } else {
        setUser(null);
        setIsAuthenticated(false);
        setIsCreator(false);
        setIsMember(false);
      }

      setIsLoading(false);
    }

    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!session?.user) {
          setUser(null);
          setIsAuthenticated(false);
          setIsCreator(false);
          setIsMember(false);
          return;
        }

        setUser(session.user);
        setIsAuthenticated(true);

        await Promise.all([
          checkMembership(session.user.id),
          checkCreator(session.user.id),
        ]);
      }
    );

    return () => {
      ignore = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setIsAuthenticated(false);
    setIsCreator(false);
    setIsMember(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        role,
        isCreator,
        isMember,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return ctx;
}
