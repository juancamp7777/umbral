"use client";

import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import UmbralLogo from "./UmbralLogo";

export default function Header() {
  const { isAuthenticated, role, logout, isLoading } = useAuth();
  const { lang, setLang, t } = useLang();

  if (isLoading) return null;

  return (
    <header className="header">
      <div className="header-left">
        <Link href="/" className="logo">
          <UmbralLogo />
        </Link>
      </div>

      <nav className="nav">
        <Link href="/explore">{t.explore}</Link>

        {!isAuthenticated ? (
          <>
            <Link href="/login">{t.login}</Link>
            <Link href="/register" className="button-primary">
              {t.register}
            </Link>
          </>
        ) : (
          <>
            <span className="welcome-text">
              {role === "creator"
                ? t.welcomeCreator
                : t.welcomeMember}
            </span>

            <Link href="/dashboard">{t.dashboard}</Link>

            <button onClick={logout} className="logout">
              {t.logout}
            </button>
          </>
        )}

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
