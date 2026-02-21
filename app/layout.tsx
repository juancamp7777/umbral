import "./globals.css";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import Link from "next/link";

// Componente Header integrado para el Layout
function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#050505]/60 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-6">
        {/* Logo con estilo Umbral */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center transition-transform group-hover:scale-110">
            <span className="text-white font-black text-sm">U</span>
          </div>
          <span className="text-xl font-bold tracking-tighter bg-gradient-to-r from-white to-gray-500 bg-clip-text text-transparent">
            Umbral
          </span>
        </Link>

        {/* Navegación Derecha */}
        <div className="flex items-center gap-6">
          <Link
            href="/explore"
            className="text-sm font-medium text-gray-400 hover:text-white transition-colors"
          >
            Explorar
          </Link>
          <Link
            href="/login"
            className="hidden md:block text-sm font-medium text-gray-400 hover:text-white transition-colors"
          >
            Entrar
          </Link>
          <Link
            href="/register"
            className="bg-white text-black text-sm font-bold px-5 py-2 rounded-full hover:bg-gray-200 transition-all shadow-lg shadow-white/5"
          >
            Únete
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="antialiased bg-[#050505] text-white">
        <LanguageProvider>
          <AuthProvider>
            <Header />
            <main>{children}</main>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
