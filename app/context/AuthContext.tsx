"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { AuthChangeEvent } from "@supabase/supabase-js";

export type UserRole = "member" | "creator" | "admin";

type AuthContextType = {
  user: any;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  isCreator: boolean;
  hasActiveSubscription: boolean;
  hasPredator: boolean; // 🎯 Entitlement herramienta de lujo MarketPredator
  membersCount: number; // <--- AGREGA ESTA LÍNEA
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

/** Clave donde se guarda la invitación (?ref=) hasta que la persona tenga cuenta. */
export const REFERRAL_KEY = "umbral_ref";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 🤝 Si la persona llegó con un enlace de invitación, se registra UNA vez en el servidor
 * (claim_referral decide si aplica: cuenta nueva, no es uno mismo, no estaba invitada). El premio
 * llega cuando participa de verdad por primera vez.
 */
async function claimStoredReferral(currentUser: any) {
  if (typeof window === "undefined" || !currentUser?.id) return;
  let stored: any = null;
  try {
    stored = JSON.parse(localStorage.getItem(REFERRAL_KEY) || "null");
  } catch {
    stored = null;
  }
  if (!stored?.ref || !UUID_RE.test(String(stored.ref))) return;
  try {
    localStorage.removeItem(REFERRAL_KEY);
  } catch {}
  if (stored.ref === currentUser.id) return;
  const community = stored.community && UUID_RE.test(String(stored.community)) ? stored.community : null;
  await supabase.rpc("claim_referral", { p_referrer: stored.ref, p_community: community });
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [hasActiveSub, setHasActiveSub] = useState(false);
  const [hasPredator, setHasPredator] = useState(false);
  const [membersCount, setMembersCount] = useState(0); // <--- AGREGA ESTA LÍNEA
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
        setHasPredator(false);
        setIsLoading(false);
        return;
      }

      // Rol y MarketPredator salen de get_my_account(): esas columnas del perfil ya no se pueden
      // leer directo (antes la consulta fallaba y TODOS quedaban como "member", incluido el admin).
      let profile: any = null;
      const { data: account, error: accountError } = await supabase.rpc("get_my_account");
      if (!accountError && account) {
        profile = account;
      } else {
        const { data: basic } = await supabase
          .from("profiles")
          .select("role, is_creator")
          .eq("id", currentUser.id)
          .maybeSingle();
        profile = basic;
      }

      setUser(currentUser);
      claimStoredReferral(currentUser);
      const userRole = (profile?.role as UserRole) || "member";
      setRole(userRole);
      setHasActiveSub(profile?.is_creator || false);
      const predActive =
        profile?.has_predator === true &&
        (!profile?.predator_expires_at || new Date(profile.predator_expires_at) > new Date());
      setHasPredator(userRole === "admin" || predActive);
      const { count } = await supabase
        .from("subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("status", "active");

      setMembersCount(count || 0);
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
    } = supabase.auth.onAuthStateChange((event: AuthChangeEvent) => {
      if (event === "SIGNED_IN") {
        loadUser();
      } else if (event === "SIGNED_OUT") {
        setUser(null);
        setRole(null);
        setHasActiveSub(false);
        setHasPredator(false);
        setIsLoading(false);
        // En /login y /register el usuario se queda donde está (ve el formulario para
        // entrar con otra cuenta); en el resto de páginas, de vuelta a la portada.
        const path = typeof window !== "undefined" ? window.location.pathname : "";
        if (path !== "/login" && path !== "/register") router.push("/");
      }
    });

    return () => subscription.unsubscribe();
  }, [router]);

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
        isCreator: role === "creator" || role === "admin",
        hasActiveSubscription: hasActiveSub,
        hasPredator,
        membersCount, // <--- AGREGA ESTA LÍNEA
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
