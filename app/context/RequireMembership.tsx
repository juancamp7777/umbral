"use client";

import { useAuth } from "./AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function RequireMembership({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isMember, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (!isMember) {
      router.push("/membership");
      return;
    }
  }, [isLoading, isAuthenticated, isMember, router]);

  if (isLoading) return null;
  if (!isAuthenticated) return null;
  if (!isMember) return null;

  return <>{children}</>;
}
