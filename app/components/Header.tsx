"use client";

import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import UmbralLogo from "./UmbralLogo";

export default function Header() {
  const { isAuthenticated, role, logout, isLoading, isAdmin } = useAuth();
  const { lang, setLang, t } = useLang();

  if (isLoading) return null;

  return (
    <header className="header">
      {/* LOGO */}
      <div className="header-left">
        <Link href="/" className="logo">
          <UmbralLogo />
        </Link>
      </div>

      {/* NAV */}
      <nav className="nav">
        <Link href="/explore">{t.explore}</Link>

        {/* USUARIO LOGUEADO */}
        {isAuthenticated && (
          <>
            <Link href="/dashboard">{t.dashboard}</Link>

            {/* CREADOR */}

            {role === "creator" && (
              <>
                <Link href="/creator/dashboard">Dashboard</Link>
                <Link href="/creator/products">Productos</Link>
              </>
            )}

            {/* ADMIN */}
            {isAdmin && (
              <Link href="/admin/communities" className="admin-link">
                Admin
              </Link>
            )}
          </>
        )}

        {/* NO LOGUEADO */}
        {!isAuthenticated ? (
          <>
            <Link href="/login">{t.login}</Link>

            <Link href="/register" className="button-primary">
              {t.register}
            </Link>
          </>
        ) : (
          <button onClick={logout} className="logout">
            {t.logout}
          </button>
        )}

        {/* IDIOMA */}
        <div className="lang-switch">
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
        </div>
      </nav>
    </header>
  );
}
