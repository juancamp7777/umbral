"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useRouter } from "next/navigation";
import { useLang } from "../context/LanguageContext";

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
      setError("Error");
      return;
    }

    router.push("/dashboard");
  }

  return (
    <main className="auth-layout">
      <section className="auth-card">
        <h1>{t.loginTitle}</h1>

        <form onSubmit={handleSubmit} className="auth-form">
          <label>{t.email}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label>{t.password}</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="button-primary">
            {t.loginButton}
          </button>
        </form>
      </section>
    </main>
  );
}
