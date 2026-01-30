"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

type UserRole = "miembro" | "creador";

type AuthContextType = {
  user: any;
  isLoggedIn: boolean;
  role: UserRole | null;
  isMember: boolean;
  isLoading: boolean;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isMember, setIsMember] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // 🔑 FUNCIÓN REAL: verificar membresía en Supabase
  async function checkMembership(userId: string) {
    const { data } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "active")
      .single();

    setIsMember(!!data);
  }

  // 🔄 Cargar sesión REAL desde Supabase
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const currentUser = data.user;

      if (currentUser) {
        setUser(currentUser);
        setIsLoggedIn(true);
        setRole("miembro"); // por ahora
        checkMembership(currentUser.id);
      } else {
        setUser(null);
        setIsLoggedIn(false);
        setRole(null);
        setIsMember(false);
      }

      setIsLoading(false);
    });
  }, []);

  function logout() {
    supabase.auth.signOut();
    setUser(null);
    setIsLoggedIn(false);
    setRole(null);
    setIsMember(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn,
        role,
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
