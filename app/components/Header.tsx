"use client";

import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import UmbralLogo from "./UmbralLogo";

export default function Header() {
  const { isLoggedIn, logout } = useAuth();

  return (
    <header className="header">
      <div className="header-left">
        <Link href="/" className="logo">
          <UmbralLogo />
        </Link>
      </div>

      <nav className="nav">
        <Link href="/explore">Explorar</Link>

        {!isLoggedIn ? (
          <>
            <Link href="/login">Entrar</Link>
            <Link href="/register" className="button-primary">
              Crear cuenta
            </Link>
          </>
        ) : (
          <>
            <Link href="/dashboard">Dashboard</Link>
            <button onClick={logout} className="logout">
              Salir
            </button>
          </>
        )}
      </nav>
    </header>
  );
}
