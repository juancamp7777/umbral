"use client";

import { useAuth } from "./AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function RequireMembership({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isLoggedIn, isMember, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // ⛔ Mientras carga el estado, NO hacemos nada
    if (isLoading) return;

    // ❌ No logueado
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }

    // ❌ Logueado pero sin membresía
    if (!isMember) {
      router.push("/membership");
      return;
    }
  }, [isLoggedIn, isMember, isLoading, router]);

  // ⛔ Mientras carga, no renderizamos nada
  if (isLoading) {
    return null;
  }

  // ⛔ Evita render si aún no cumple
  if (!isLoggedIn || !isMember) {
    return null;
  }

  // ✅ Todo bien
  return <>{children}</>;
}

