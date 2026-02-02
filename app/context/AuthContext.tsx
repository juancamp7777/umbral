"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

type UserRole = "member" | "creator";

type AuthContextType = {
  user: any;
  isLoggedIn: boolean;
  userRole: UserRole | null;
  isMember: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [isMember, setIsMember] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // 🔑 Verificar membresía real
  async function checkMembership(userId: string) {
    const { data } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    setIsMember(!!data);
  }

  // 🔄 Sincronizar sesión REAL (login / logout / refresh)
  useEffect(() => {
    const syncSession = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        setUser(user);
        setIsLoggedIn(true);

        // ⚠️ Por ahora: default member
        // luego se puede leer de profiles
        setUserRole("member");

        await checkMembership(user.id);
      } else {
        setUser(null);
        setIsLoggedIn(false);
        setUserRole(null);
        setIsMember(false);
      }

      setIsLoading(false);
    };

    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncSession();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setIsLoggedIn(false);
    setUserRole(null);
    setIsMember(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn,
        userRole,
        isMember,
        isLoading,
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
