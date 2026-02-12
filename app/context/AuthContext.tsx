"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export type UserRole = "member" | "creator" | "admin";

type AuthContextType = {
  user: any;
  isAuthenticated: boolean;
  role: UserRole | null;
  isMember: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isMember, setIsMember] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  async function loadUserData(currentUser: any) {
    // 👉 Buscar rol en profiles
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", currentUser.id)
      .single();

    const userRole = profile?.role || "member";

    setRole(userRole);
    setIsMember(
      userRole === "member" || userRole === "creator" || userRole === "admin",
    );
  }

  useEffect(() => {
    async function loadSession() {
      const { data } = await supabase.auth.getUser();
      const currentUser = data.user;

      if (currentUser) {
        setUser(currentUser);
        await loadUserData(currentUser);
      } else {
        setUser(null);
        setRole(null);
        setIsMember(false);
      }

      setIsLoading(false);
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadSession();
    });

    return () => subscription.unsubscribe();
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
        isAuthenticated: !!user,
        role,
        isMember,
        isAdmin: role === "admin",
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
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
