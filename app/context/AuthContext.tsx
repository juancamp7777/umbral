"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export type UserRole = "member" | "creator";

export type AuthContextType = {
  user: any | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isMember: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isMember, setIsMember] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  async function checkMembership(userId: string) {
    const { data } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    setIsMember(!!data);
  }

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      const currentUser = data.user;

      if (currentUser) {
        setUser(currentUser);

        // 🔑 LÓGICA DE ROL (SIMPLE Y CLARA)
        // hoy: todos son member
        // mañana: creator = member + tiene comunidad
        setRole("member");

        await checkMembership(currentUser.id);
      } else {
        setUser(null);
        setRole(null);
        setIsMember(false);
      }

      setIsLoading(false);
    });
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setRole(null);
    setIsMember(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated: !!user,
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
