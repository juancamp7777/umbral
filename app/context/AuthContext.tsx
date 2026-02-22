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
  hasActiveSubscription: boolean;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [hasActiveSub, setHasActiveSub] = useState(false);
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

      // 1. Buscamos tanto el role como nuestra nueva columna is_creator
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_creator") // <-- Cambiado: usamos is_creator
        .eq("id", currentUser.id)
        .maybeSingle();

      setUser(currentUser);

      // 2. Si eres tú, superpoderes automáticos
      if (currentUser.email === "juancampos77774444@gmail.com") {
        setRole("admin");
        setHasActiveSub(true);
      } else {
        // 3. Para el resto, leemos la DB
        const userRole = (profile?.role as UserRole) || "member";
        setRole(userRole);
        // Si tiene is_creator en true, tiene suscripción activa
        setHasActiveSub(profile?.is_creator || false);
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
        // Ahora es Creador si tiene el ROL o si tiene la suscripción ACTIVA
        isCreator: role === "creator" || hasActiveSub,
        isMember: true,
        hasActiveSubscription: hasActiveSub,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
} // <--- ESTA ES LA LLAVE QUE FALTABA

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
