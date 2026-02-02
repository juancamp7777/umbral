"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useRouter } from "next/navigation";
import { useLang } from "../context/LanguageContext";
import UmbralLogo from "../components/UmbralLogo";

export default function LoginPage() {
  const { t } = useLang();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(t.loginError ?? "Error al iniciar sesión");
      return;
    }

    router.push("/dashboard");
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        {/* LOGO */}
        <div style={{ marginBottom: 24, textAlign: "center" }}>
          <UmbralLogo size={56} />
        </div>

        {/* TITULO */}
        <h1 className="auth-title">{t.loginTitle}</h1>
        <p className="auth-subtitle">
          {t.loginSubtitle ??
            "Accede a tu cuenta y continúa construyendo conocimiento real."}
        </p>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            {t.email}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            {t.password}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="button-primary">
            {t.loginButton}
          </button>
        </form>
      </section>
    </main>
  );
}
