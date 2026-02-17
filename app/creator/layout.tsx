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
    // Solo actuamos cuando el AuthContext dice que ya terminó de cargar inicialmente
    if (!isLoading) {
      // Damos un margen de 800ms para que el rol se asiente (importante en Vercel)
      const timer = setTimeout(() => {
        if (!user) {
          // Si después de la espera no hay usuario, mandamos a login
          router.push("/login");
        } else if (role !== "creator" && role !== "admin") {
          // Si hay usuario pero el rol no coincide, lo sacamos a la landing
          console.log("Acceso denegado. Rol detectado:", role);
          router.push("/");
        } else {
          // Si todo está bien, quitamos la pantalla de verificación
          setIsVerifying(false);
        }
      }, 800);

      return () => clearTimeout(timer);
    }
  }, [user, role, isLoading, router]);

  // --- SECCIÓN "EL ESPÍA" ---
  // Este bloque reemplaza la pantalla de carga para mostrarte qué detecta Vercel
  if (isLoading || isVerifying) {
    return (
      <div
        style={{
          padding: "100px 20px",
          textAlign: "center",
          fontFamily: "sans-serif",
          backgroundColor: "#f4f4f4",
          minHeight: "100vh",
        }}
      >
        <div
          style={{
            backgroundColor: "white",
            padding: "30px",
            borderRadius: "12px",
            boxShadow: "0 4px 6px rgba(0,0,0,0.1)",
            display: "inline-block",
            minWidth: "300px",
          }}
        >
          <h2 style={{ color: "#333" }}>Verificando Seguridad...</h2>
          <hr style={{ margin: "20px 0", opacity: 0.2 }} />

          <div style={{ textAlign: "left", marginBottom: "20px" }}>
            <p style={{ fontSize: "18px" }}>
              <strong>Estado Auth:</strong>{" "}
              {isLoading ? "Cargando... ⏳" : "Listo ✅"}
            </p>
            <p style={{ fontSize: "18px" }}>
              <strong>User:</strong> {user ? "Conectado ✅" : "No detectado ❌"}
            </p>
            <p style={{ fontSize: "18px" }}>
              <strong>Role:</strong>{" "}
              {role ? (
                <span style={{ color: "green", fontWeight: "bold" }}>
                  {role}
                </span>
              ) : (
                <span style={{ color: "orange" }}>Buscando... ⏳</span>
              )}
            </p>
          </div>

          <p style={{ fontSize: "12px", color: "#666", marginBottom: "20px" }}>
            Si el rol se queda en "Buscando", hay un problema con la tabla
            profiles.
          </p>

          <button
            onClick={() => router.push("/login")}
            style={{
              backgroundColor: "#0070f3",
              color: "white",
              border: "none",
              padding: "10px 20px",
              borderRadius: "5px",
              cursor: "pointer",
            }}
          >
            Reintentar Login Manual
          </button>
        </div>
      </div>
    );
  }

  // Si pasó las validaciones, mostramos el Dashboard o Products
  return <>{children}</>;
}
