"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";

export default function Header() {

  const { isAuthenticated, isAdmin, logout } = useAuth();
  const { lang, setLang } = useLang();

  return (
    <header className="header">

      <nav className="nav">

        <Link href="/" className="logo">
          Umbral
        </Link>

        <div className="nav-links">

          <Link href="/explore">Explorar</Link>

          {isAuthenticated && (
            <Link href="/dashboard">Dashboard</Link>
          )}

          {/* 🔥 ADMIN SOLO SI ES ADMIN */}
          {isAdmin && (
            <Link href="/admin/communities">
              Admin
            </Link>
          )}

        </div>

        <div className="nav-right">

          {/* Idioma */}
          <button
            onClick={() => setLang("es")}
            className={lang === "es" ? "lang-active" : ""}
          >
            ES
          </button>

          <button
            onClick={() => setLang("en")}
            className={lang === "en" ? "lang-active" : ""}
          >
            EN
          </button>

          {/* Logout */}
          {isAuthenticated && (
            <button onClick={logout} className="logout">
              Salir
            </button>
          )}

        </div>

      </nav>

    </header>
  );
}
