"use client";
import Link from "next/link";
import { useLang } from "../context/LanguageContext";

export default function Header() {
  const { t } = useLang();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#050505]/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-2xl tracking-tighter"
        >
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <span className="text-white">U</span>
          </div>
          <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Umbral
          </span>
        </Link>

        {/* Navigation Central - Desktop */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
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
          <Link
            href="/login"
            className="text-sm font-medium text-gray-400 hover:text-white transition-colors"
          >
            Entrar
          </Link>
          <Link
            href="/register"
            className="hidden md:inline-flex h-9 items-center justify-center rounded-full bg-white px-5 text-sm font-bold text-black hover:bg-gray-200 transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)]"
          >
            Únete
          </Link>
        </div>
      </div>
    </header>
  );
}
