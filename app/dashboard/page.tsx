"use client";

import { useAuth } from "../context/AuthContext";
import RequireMembership from "../context/RequireMembership";
import Link from "next/link";

// 1. Componente de Tarjeta
function Card({
  title,
  description,
  icon,
  href = "#",
}: {
  title: string;
  description: string;
  icon: string;
  href?: string;
}) {
  return (
    <Link href={href} className="group relative">
      <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-blue-900 rounded-[32px] opacity-20 group-hover:opacity-100 transition duration-500 blur"></div>
      <div className="relative bg-[#0a0a0a] border border-white/10 p-8 rounded-[30px] h-full flex flex-col justify-between hover:border-white/20 transition-all">
        <div>
          <span className="text-4xl mb-6 block group-hover:scale-110 transition-transform duration-300">
            {icon}
          </span>
          <h3 className="text-xl font-black uppercase italic tracking-tighter mb-2">
            {title}
          </h3>
          <p className="text-gray-500 text-xs leading-relaxed uppercase tracking-widest font-bold opacity-70 group-hover:opacity-100 transition-opacity">
            {description}
          </p>
        </div>
        <div className="mt-8 flex items-center gap-2 text-[10px] font-black tracking-[0.3em] text-blue-500 uppercase">
          Explorar <span>→</span>
        </div>
      </div>
    </Link>
  );
}

// 2. Vista de Miembro
function DashboardMember() {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="mb-12">
        <h2 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-none mb-4">
          Explorar
        </h2>
        <p className="text-gray-500 text-sm uppercase tracking-[0.4em] font-bold border-l-2 border-blue-600 pl-4">
          Encuentra comunidades alineadas con tus intereses
        </p>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card
          icon="🌐"
          title="Comunidades"
          description="Descubre espacios activos y nuevos creadores."
          href="/explore"
        />
        <Card
          icon="⚡"
          title="Mis Espacios"
          description="Accede a los umbrales donde ya participas."
          href="/mis-comunidades"
        />
        <Card
          icon="📚"
          title="Cursos"
          description="Aprende con contenido exclusivo."
          href="/cursos"
        />
      </div>
    </div>
  );
}

// 3. Vista de Creador (Aquí inyectamos el botón)
function DashboardCreator() {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="mb-12">
        <h2 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-none mb-4 text-blue-500">
          Panel del Creador
        </h2>
        <p className="text-gray-500 text-sm uppercase tracking-[0.4em] font-bold border-l-2 border-white/20 pl-4">
          Construye comunidad y escala tu negocio
        </p>
      </header>

      {/* BLOQUE DE CREACIÓN QUIRÚRGICO */}
      <div className="mb-12 p-8 bg-gradient-to-br from-blue-600/10 to-transparent border border-blue-500/20 rounded-[40px] flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-black uppercase italic tracking-tighter">
            Fundar un nuevo Umbral
          </h2>
          <p className="text-gray-400 text-[10px] uppercase tracking-widest mt-1">
            Expande tu autoridad y crea un nuevo espacio
          </p>
        </div>
        <Link
          href="/creator/new-community"
          className="bg-white text-black px-10 py-4 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] hover:bg-blue-600 hover:text-white transition-all"
        >
          + COMENZAR CREACIÓN
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card
          icon="💎"
          title="Gestionar Productos"
          description="Define precios y accesos."
          href="/creator/products"
        />
        <Card
          icon="📊"
          title="Gestión y Actividad"
          description="Analiza el crecimiento de tus miembros."
          href="/creator/analytics"
        />
      </div>
    </div>
  );
}

// 4. Componente de Exportación Único
export default function DashboardPage() {
  const { role, isLoading, isAdmin } = useAuth();

  if (isLoading)
    return (
      <div className="h-screen bg-black flex items-center justify-center">
        <span className="text-[10px] font-black tracking-[1em] uppercase animate-pulse text-blue-500">
          Cargando Sistema...
        </span>
      </div>
    );

  return (
    <main className="min-h-screen bg-[#050505] text-white pt-32 pb-20 px-6 font-sans">
      <div className="max-w-6xl mx-auto">
        {/* El admin ve ambos, los demás según su rol */}
        {isAdmin ? (
          <div className="space-y-20">
            <DashboardCreator />
            <div className="pt-20 border-t border-white/5">
              <DashboardMember />
            </div>
          </div>
        ) : role === "creator" ? (
          <DashboardCreator />
        ) : (
          <DashboardMember />
        )}
      </div>
    </main>
  );
}
