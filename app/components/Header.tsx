"use client";

import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import UmbralLogo from "./UmbralLogo";

export default function Header() {
  const { isLoggedIn, role, logout } = useAuth();
  const { lang, setLang, t } = useLang();

  return (
    <header className="header">
      <div>
        <Link href="/" className="logo">
          <UmbralLogo />
        </Link>

        <nav className="nav">
          <Link href="/explore">{t.explore}</Link>

          {isLoggedIn ? (
            <>
              <span className="welcome-text">
                {role === "creator"
                  ? t.welcomeCreator
                  : t.welcomeMember}
              </span>

              <button onClick={logout} className="logout">
                {t.logout}
              </button>
            </>
          ) : (
            <>
              <Link href="/login">{t.login}</Link>
              <Link href="/register" className="button-primary">
                {t.register}
              </Link>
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
      </div>
    </header>
  );
}
