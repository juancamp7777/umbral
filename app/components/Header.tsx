"use client";
import Link from "next/link";
import { useLang } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext"; // Importamos el motor de permisos

export default function Header() {
  const { t } = useLang();
  const { user, isAdmin, isCreator } = useAuth(); // Obtenemos el rango del usuario

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#050505]/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-2xl tracking-tighter"
        >
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <span className="text-white font-black">U</span>
          </div>
          <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent uppercase italic">
            Umbral
          </span>
        </Link>

        {/* Navigation Central - Desktop */}
        <nav className="hidden md:flex items-center gap-8 text-[10px] font-black uppercase tracking-[0.2em] text-gray-500">
          <Link href="/explore" className="hover:text-white transition-colors">
            {t.explore}
          </Link>
          <Link href="/about" className="hover:text-white transition-colors">
            Nosotros
          </Link>
          <Link href="/pricing" className="hover:text-white transition-colors">
            Premium
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-4">
          {/* BOTÓN MAESTRO: Solo para Admin o Creadores que ya pagaron */}
          {(isAdmin || isCreator) && (
            <Link
              href="/creator/new-community"
              className="group flex items-center gap-2 bg-blue-600/10 border border-blue-500/30 px-4 py-2 rounded-xl transition-all hover:bg-blue-600 hover:border-blue-500"
            >
              <span className="text-blue-500 group-hover:text-white animate-pulse">
                ✦
              </span>
              <span className="text-[9px] font-black uppercase tracking-widest text-blue-400 group-hover:text-white">
                {isAdmin ? "ADMIN" : "FUNDAR"}
              </span>
            </Link>
          )}

          {!user ? (
            <>
              <Link
                href="/login"
                className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white transition-colors"
              >
                Entrar
              </Link>
              <Link
                href="/register"
                className="hidden md:inline-flex h-9 items-center justify-center rounded-full bg-white px-5 text-[10px] font-black uppercase tracking-widest text-black hover:bg-gray-200 transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)]"
              >
                Únete
              </Link>
            </>
          ) : (
            <Link
              href="/dashboard"
              className="h-8 w-8 rounded-full border border-white/20 bg-white/5 flex items-center justify-center text-[10px] font-bold hover:border-blue-500 transition-all"
            >
              {user.email?.charAt(0).toUpperCase()}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
