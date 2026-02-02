"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export type UserRole = "member" | "creator";

export type AuthContextType = {
  user: any;
  isLoggedIn: boolean;
  role: UserRole | null;
  isMember: boolean;
  isLoading: boolean;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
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
        setIsLoggedIn(true);

        // 🔒 POR AHORA TODOS SON MEMBER
        setRole("member");

        await checkMembership(currentUser.id);
      } else {
        setUser(null);
        setIsLoggedIn(false);
        setRole(null);
        setIsMember(false);
      }

      setIsLoading(false);
    });
  }, []);

  async function logout() {
    await supabase.auth.signOut();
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
