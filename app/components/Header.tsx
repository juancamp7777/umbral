"use client";
import Link from "next/link";
import { useLang } from "../context/LanguageContext";
import { useAuth } from "../context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function Header() {
  const { t } = useLang();
  const { user, isAdmin, isCreator } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh(); // Refresca para limpiar el estado
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#050505]/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-2xl tracking-tighter"
        >
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center font-black">
            U
          </div>
          <span className="bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent uppercase italic">
            Umbral V2
          </span>
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-4">
          {/* BOTÓN DE PODER: Para Admin y Creadores que pagaron */}
          {(isAdmin || isCreator) && (
            <Link
              href="/creator/new-community"
              className="group flex items-center gap-2 bg-blue-600/10 border border-blue-500/30 px-4 py-2 rounded-xl transition-all hover:bg-blue-600 hover:border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.1)]"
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
            <Link
              href="/login"
              className="text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white transition-colors"
            >
              {t.login || "Entrar"}
            </Link>
          ) : (
            <div className="flex items-center gap-3">
              {/* Inicial de Usuario */}
              <div className="h-8 w-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-[10px] font-bold text-blue-500 uppercase">
                {user.email?.charAt(0)}
              </div>

              {/* BOTÓN SALIR */}
              <button
                onClick={handleSignOut}
                className="text-[9px] font-black uppercase tracking-widest text-red-500/60 hover:text-red-500 border border-red-500/10 hover:border-red-500/40 px-3 py-1.5 rounded-lg transition-all"
              >
                Salir
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
