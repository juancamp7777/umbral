"use client";

import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import UmbralLogo from "./UmbralLogo";
import { useLang } from "../context/LanguageContext";

export default function Header() {
  const { isLoggedIn, logout } = useAuth();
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

        {/* 🌍 LANG */}
        <div className="lang-switch">
          <button onClick={() => setLang("es")}>🇪🇸</button>
          <button onClick={() => setLang("en")}>🇺🇸</button>
        </div>
      </nav>
    </header>
  );
}
