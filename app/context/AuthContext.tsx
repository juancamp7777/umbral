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
  refreshAuth: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = async () => {
    try {
      // No ponemos isLoading(true) aquí para evitar bucles visuales innecesarios
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !currentUser) {
        setUser(null);
        setRole(null);
        setIsLoading(false);
        return;
      }

      // Intentamos obtener el perfil con el rol
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUser.id)
        .single();

      if (profileError) {
        console.error(
          "Error obteniendo perfil en Vercel:",
          profileError.message,
        );
        // Si hay error, por defecto es member para no romper la app
        setRole("member");
      } else {
        setRole((profile?.role as UserRole) || "member");
      }

      setUser(currentUser);
    } catch (err) {
      console.error("Error crítico en AuthContext:", err);
    } finally {
      // Solo al final de todo liberamos la pantalla de carga
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Ejecución inicial
    loadUser();

    // Escuchar cambios de sesión
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        await loadUser();
      } else if (event === "SIGNED_OUT") {
        setUser(null);
        setRole(null);
        setIsLoading(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setRole(null);
    window.location.href = "/"; // Limpieza total redireccionando al home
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
        refreshAuth: loadUser,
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
