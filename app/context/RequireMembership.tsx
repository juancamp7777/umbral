"use client";

import { useAuth } from "./AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function RequireMembership({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, role, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    // SOLO miembros normales necesitan suscripción
    if (role === "member") {
      router.push("/membership");
      return;
    }
  }, [isLoading, isAuthenticated, role, router]);

  if (isLoading) return null;
  if (!isAuthenticated) return null;
  if (role === "member") return null;

  return <>{children}</>;
}
