"use client";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, role, isLoading } = useAuth();
  const router = useRouter();
  const [isVerifying, setIsVerifying] = useState(true);

  useEffect(() => {
    // Si terminó de cargar el Auth inicial
    if (!isLoading) {
      // Damos un pequeño margen de 500ms para que el rol se asiente
      const timer = setTimeout(() => {
        if (!user) {
          router.push("/login");
        } else if (role !== "creator" && role !== "admin") {
          console.log("Acceso denegado. Rol detectado:", role);
          router.push("/"); // Aquí es donde te está mandando ahora
        } else {
          setIsVerifying(false); // Todo OK, dejamos de verificar
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [user, role, isLoading, router]);

  // Si está cargando el Auth o estamos en la cámara de espera, no mostramos nada aún
  if (isLoading || isVerifying) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          flexDirection: "column",
        }}
      >
        <p>Verificando permisos de seguridad...</p>
        {/* Esto te ayudará a debuguear en Vercel */}
        <span style={{ fontSize: "10px", color: "#ccc" }}>
          Status:{" "}
          {isLoading
            ? "Cargando Auth"
            : `Validando Rol: ${role || "buscando..."}`}
        </span>
      </div>
    );
  }

  return <>{children}</>;
}
