"use client";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, role, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Solo actuamos cuando ya sabemos quién es el usuario (isLoading: false)
    if (!isLoading) {
      if (!user) {
        router.push("/login");
      } else if (role !== "creator" && role !== "admin") {
        // Si es un "miembro" intentando entrar a zona de creadores, lo mandamos fuera
        router.push("/");
      }
    }
  }, [user, role, isLoading, router]);

  // Mientras carga la sesión, mostramos un estado neutro para no romper el diseño
  if (isLoading) {
    return (
      <div
        style={{ padding: "100px", textAlign: "center", minHeight: "100vh" }}
      >
        <p>Verificando permisos de creador...</p>
      </div>
    );
  }

  // Solo si es creador o admin permitimos que se renderice el contenido
  if (user && (role === "creator" || role === "admin")) {
    return <>{children}</>;
  }

  return null;
}
