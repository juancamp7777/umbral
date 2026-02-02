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
    if (!isLoading && (!isAuthenticated || !isMember)) {
      router.push("/membership");
    }
  }, [isLoading, isAuthenticated, isMember, router]);

  if (isLoading) return null;
  if (!isAuthenticated || !isMember) return null;

  return <>{children}</>;
}
