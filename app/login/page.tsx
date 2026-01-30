"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      setError("Correo o contraseña incorrectos");
      return;
    }

    // ✅ Supabase inicia sesión
    // ✅ AuthContext se actualiza SOLO
    router.push("/membership");
  }

  return (
    <main className="auth-layout">
      <section className="auth-card">
        <h1>Entrar a Umbral</h1>
        <p className="auth-description">
          Accede a comunidades donde el conocimiento sí importa.
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="field">
            <label>Correo</label>
            <input
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>Contraseña</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="button-primary button-large">
            Entrar
          </button>
        </form>
      </section>
    </main>
  );
}
