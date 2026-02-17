"use client";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isCreator, isLoading } = useAuth();
  const pathname = usePathname();

  // 1. Mientras verifica si es creador, mostramos pantalla de carga
  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white">
        <div className="text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">
            Cargando Ecosistema...
          </p>
        </div>
      </div>
    );
  }

  // 2. Si no es creador (y el middleware no lo sacó antes), no renderizamos nada
  if (!isCreator) return null;

  const menuItems = [
    { name: "Dashboard", href: "/creator/dashboard", icon: "📊" },
    { name: "Mis Comunidades", href: "/creator/communities", icon: "🌐" },
    { name: "Productos", href: "/creator/products", icon: "🛍️" },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* SIDEBAR FIJO */}
      <aside className="fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-200 hidden md:flex flex-col">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-2xl font-black text-blue-600 tracking-tighter">
            UMBRAL
          </h2>
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
            Creator Hub
          </p>
        </div>

        <nav className="flex-1 mt-6 px-4 space-y-2">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center space-x-3 p-3 rounded-xl transition-all duration-200 ${
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-200"
                    : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                <span className="font-semibold">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-xs text-gray-500 font-medium text-center italic">
              "Mejor que todos"
            </p>
          </div>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL (Con margen para no quedar debajo del sidebar) */}
      <div className="flex-1 md:ml-64 flex flex-col">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-10 flex items-center justify-between px-8">
          <div className="md:hidden font-bold text-blue-600">UMBRAL</div>
          <div className="ml-auto flex items-center space-x-4">
            {/* Aquí podrías poner un botón de cerrar sesión o el avatar */}
            <span className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs border border-blue-200">
              C
            </span>
          </div>
        </header>

        <main className="p-8">{children}</main>
      </div>
    </div>
  );
}
