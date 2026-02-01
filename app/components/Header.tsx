"use client";

import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import UmbralLogo from "./UmbralLogo";
import { useLang } from "../context/LanguageContext";

export default function Header() {
  
  const { isLoggedIn, user, logout } = useAuth();
  const { lang, setLang, t } = useLang();

  return (
    <header className="header">
      <div className="header-left">
        <Link href="/" className="logo">
          <UmbralLogo />
        </Link>
      </div>

      <nav className="nav">
        <Link href="/explore">{t.explore}</Link>

{isLoggedIn && (
  <span className="welcome-text">
    {lang === "es"
      ? `Bienvenido, ${user?.role === "creator" ? "Creador" : "Miembro"}`
      : `Welcome, ${user?.role === "creator" ? "Creator" : "Member"}`}
  </span>
)}

        {!isLoggedIn ? (
          <>
            <Link href="/login">{t.login}</Link>
            <Link href="/register" className="button-primary">
              {t.register}
            </Link>
          </>
        ) : (
          <>
            <Link href="/dashboard">{t.dashboard}</Link>
            <button onClick={logout} className="logout">
              {t.logout}
            </button>
          </>
        )}

        {/* 🌍 Idioma */}
       <div className="lang-switch">
  <button
    onClick={() => setLang("es")}
    className={lang === "es" ? "lang-active" : ""}
    aria-label="Español"
  >
    ES
  </button>
  <button
    onClick={() => setLang("en")}
    className={lang === "en" ? "lang-active" : ""}
    aria-label="English"
  >
    EN
  </button>
</div>

      </nav>
    </header>
  );
}
