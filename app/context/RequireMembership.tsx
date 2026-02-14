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

    // 🔥 Permitir member, creator y admin
    if (role !== "member" && role !== "creator" && role !== "admin") {
      router.push("/membership");
      return;
    }
  }, [isLoading, isAuthenticated, role, router]);

  if (isLoading) return null;
  if (!isAuthenticated) return null;
  if (role !== "member" && role !== "creator" && role !== "admin") return null;

  return <>{children}</>;
}
