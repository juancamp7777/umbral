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
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isMember, setIsMember] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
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
    const loadSession = async () => {
      const { data } = await supabase.auth.getUser();
      const currentUser = data.user;

      if (!currentUser) {
        setUser(null);
        setIsAuthenticated(false);
        setRole(null);
        setIsMember(false);
        setIsAdmin(false);
        setIsLoading(false);
        return;
      }

      setUser(currentUser);
      setIsAuthenticated(true);

      // 🔥 ESTE ES EL FIX REAL
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .single();

      const dbRole = profile?.role || "member";

      setRole(dbRole);

      if (dbRole === "admin") setIsAdmin(true);

      await checkMembership(currentUser.id);

      setIsLoading(false);
    };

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
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        role,
        isMember,
        isAdmin,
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
