"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export type UserRole = "member" | "creator" | "admin";

type AuthContextType = {
  user: any;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  isCreator: boolean;
  isMember: boolean;
  hasActiveSubscription: boolean; // <-- NUEVO: Control de los $29
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [hasActiveSub, setHasActiveSub] = useState(false); // <-- NUEVO
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const loadUser = async () => {
    try {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();

      if (!currentUser) {
        setUser(null);
        setRole(null);
        setHasActiveSub(false);
        setIsLoading(false);
        return;
      }

      // 1. Buscamos el ROL y la SUSCRIPCIÓN en el perfil
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, has_active_subscription") // <-- Traemos ambos
        .eq("id", currentUser.id)
        .single();

      setUser(currentUser);

      // 2. LÓGICA DE ROLES Y PRIVILEGIOS
      if (currentUser.email === "juancampos77774444@gmail.com") {
        setRole("admin");
        setHasActiveSub(true); // El admin no paga
      } else {
        const userRole = (profile?.role as UserRole) || "member";
        setRole(userRole);
        // Si es creador, verificamos si pagó los $29
        setHasActiveSub(profile?.has_active_subscription || false);
      }
    } catch (error) {
      console.error("Auth error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        loadUser();
      } else if (event === "SIGNED_OUT") {
        setUser(null);
        setRole(null);
        setHasActiveSub(false);
        setIsLoading(false);
        router.push("/");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated: !!user,
        isLoading,
        isAdmin: role === "admin",
        isCreator: role === "creator",
        isMember: role === "member",
        hasActiveSubscription: hasActiveSub, // <-- Exportamos el estado de pago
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
