"use client";

import { useAuth } from "../context/AuthContext";
import RequireMembership from "../context/RequireMembership";

function Card({ title, description }: { title: string; description: string }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

function DashboardMember() {
  return (
    <>
      <h2 className="dashboard-title">Explorar</h2>
      <p className="dashboard-subtitle">
        Encuentra comunidades alineadas con tus intereses.
      </p>

      <div className="grid">
        <Card
          title="Explorar comunidades"
          description="Descubre espacios activos y nuevos creadores."
        />
        <Card
          title="Mis comunidades"
          description="Accede a los lugares donde ya participas."
        />
        <Card
          title="Cursos"
          description="Aprende con contenido creado por expertos."
        />
      </div>
    </>
  );
}

function DashboardCreator() {
  return (
    <>
      <h2 className="dashboard-title">Panel del creador</h2>
      <p className="dashboard-subtitle">
        Construye comunidad, aporta valor y crece.
      </p>

      <div className="grid">
        <Card
          title="Crear comunidad"
          description="Abre un nuevo espacio y define su propósito."
        />
        <Card
          title="Actividad"
          description="Gestiona y haz crecer tu comunidad."
        />
      </div>
    </>
  );
}

export default function DashboardPage() {
  const { role, isLoading } = useAuth();

  if (isLoading) return null;

  return (
    <RequireMembership>
      <main className="dashboard">
        {(role === "member" || role === "admin") && <DashboardMember />}
        {role === "creator" && <DashboardCreator />}
      </main>
    </RequireMembership>
  );
}
