"use client";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function RequireMembership({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, role, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Si terminó de cargar y no hay usuario o no es creador/admin, fuera.
    if (!isLoading && (!user || (role !== "creator" && role !== "admin"))) {
      router.push("/login"); // O a donde quieras mandarlos
    }
  }, [user, role, isLoading, router]);

  if (isLoading) return <p>Cargando seguridad...</p>;

  // Solo mostramos el contenido si cumple los requisitos
  if (user && (role === "creator" || role === "admin")) {
    return <>{children}</>;
  }

  return null;
}
