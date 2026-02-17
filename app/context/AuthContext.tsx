"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

export type UserRole = "member" | "creator" | "admin";

type AuthContextType = {
  user: any;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  isCreator: boolean;
  isMember: boolean;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = async () => {
    try {
      setIsLoading(true); // Bloqueamos el estado de carga mientras verificamos

      const { data: authData, error: authError } =
        await supabase.auth.getUser();
      const currentUser = authData?.user;

      if (authError || !currentUser) {
        setUser(null);
        setRole(null);
        setIsLoading(false);
        return;
      }

      // 1. Buscamos el rol en la tabla profiles
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .single();

      if (profileError) {
        console.error("Error al obtener perfil:", profileError.message);
      }

      const userRole = profile?.role as UserRole;

      // 2. ACTUALIZACIÓN SIMULTÁNEA
      // Establecemos primero los datos y AL FINAL el estado de carga
      setUser(currentUser);
      setRole(userRole || "member");
    } catch (error) {
      console.error("Error crítico en AuthContext:", error);
    } finally {
      // Solo después de tener usuario y rol (o fallar), liberamos la carga
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      // Si el usuario cierra sesión, reseteamos todo inmediatamente
      if (event === "SIGNED_OUT") {
        setUser(null);
        setRole(null);
        setIsLoading(false);
      } else {
        loadUser();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setRole(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated: !!user,
        isLoading,
        isAdmin: role === "admin",
        isCreator: role === "creator",
        isMember: role === "member" || role === "creator" || role === "admin",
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
