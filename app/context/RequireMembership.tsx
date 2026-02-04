"use client";

import { useAuth } from "./AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function RequireMembership({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isMember, isAdmin, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (!isMember && !isAdmin) {
      router.push("/membership");
      return;
    }
  }, [isLoading, isAuthenticated, isMember, isAdmin, router]);

  if (isLoading) return null;
  if (!isAuthenticated) return null;
  if (!isMember && !isAdmin) return null;

  return <>{children}</>;
}
