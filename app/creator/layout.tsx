"use client";

import { useAuth } from "@/context/AuthContext";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { role, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  // Fundar una comunidad es gratis para cualquier usuario con sesión: al crearla queda como creador.
  const isFoundingPage = pathname === "/creator/new-community";
  const allowed = role === "creator" || role === "admin" || isFoundingPage;

  useEffect(() => {
    // Solo actuamos cuando el AuthContext ha terminado de verificar
    if (!isLoading) {
      if (!isAuthenticated) {
        router.push("/login");
      } else if (!allowed) {
        router.push("/");
      }
    }
  }, [role, isLoading, isAuthenticated, router, allowed]);

  // 1. Pantalla de carga limpia y minimalista
  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <p className="text-xs font-bold uppercase tracking-widest text-gray-400">
            Verificando Credenciales
          </p>
        </div>
      </div>
    );
  }

  // 2. Si no cumple los requisitos, no renderizamos nada para evitar el "parpadeo" de contenido prohibido
  if (!isAuthenticated || !allowed) {
    return null;
  }

  // 3. Renderizamos el ecosistema limpio
  // Fondo transparente: las páginas del creador son oscuras (texto blanco) y usan el fondo general.
  return <div className="min-h-screen bg-transparent">{children}</div>;
}
