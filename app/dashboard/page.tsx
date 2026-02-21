"use client";

import { useAuth } from "../context/AuthContext";
import RequireMembership from "../context/RequireMembership";
import Link from "next/link";

// Componente de Tarjeta Premium Limpio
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
          description="Descubre espacios activos y nuevos creadores en la red."
          href="/explore"
        />
        <Card
          icon="⚡"
          title="Mis Espacios"
          description="Accede a los umbrales donde ya participas activamente."
          href="/mis-comunidades"
        />
        <Card
          icon="📚"
          title="Cursos"
          description="Aprende con contenido exclusivo creado por expertos."
          href="/cursos"
        />
      </div>
    </div>
  );
}

function DashboardCreator() {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header className="mb-12">
        <h2 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter leading-none mb-4 text-blue-500">
          Panel del Creador
        </h2>
        <p className="text-gray-500 text-sm uppercase tracking-[0.4em] font-bold border-l-2 border-white/20 pl-4">
          Construye comunidad, aporta valor y escala tu negocio
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card
          icon="💎"
          title="Crear Comunidad"
          description="Abre un nuevo espacio, define su propósito y empieza a cobrar."
          href="/creator/setup"
        />
        <Card
          icon="📊"
          title="Gestión y Actividad"
          description="Analiza el crecimiento y gestiona a tus miembros premium."
          href="/creator/analytics"
        />
      </div>

      <div className="mt-12 p-10 bg-gradient-to-br from-blue-900/20 to-black border border-blue-500/20 rounded-[40px] flex justify-between items-center">
        <div>
          <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest block mb-2">
            Estado de Ventas
          </span>
          <h4 className="text-3xl font-black italic tracking-tighter uppercase">
            Listo para escalar
          </h4>
        </div>
        <Link
          href="/creator/products"
          className="bg-white text-black px-10 py-4 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-600 hover:text-white transition-all"
        >
          Gestionar Precios
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { role, isLoading } = useAuth();

  if (isLoading)
    return (
      <div className="h-screen bg-black flex items-center justify-center">
        <span className="text-[10px] font-black tracking-[1em] uppercase animate-pulse text-blue-500">
          Cargando Sistema...
        </span>
      </div>
    );

  return (
    <RequireMembership>
      <main className="min-h-screen bg-[#050505] text-white pt-32 pb-20 px-6 font-sans">
        <div className="max-w-6xl mx-auto">
          {(role === "member" || role === "admin") && <DashboardMember />}
          {role === "creator" && <DashboardCreator />}
        </div>
      </main>
    </RequireMembership>
  );
}
