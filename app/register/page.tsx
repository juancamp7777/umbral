"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Role = "miembro" | "creador";

export default function RegisterPage() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<Role | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!role) return;

    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { role },
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/login");
  }

  return (
    <main className="register">
      {step === 1 && (
        <section className="register-step">
          <h1>¿Cómo quieres entrar a Umbral?</h1>
          <p className="subtitle">
            Elige el rol que mejor representa tu intención.
          </p>

          <div className="role-grid">
            <button
              className="role-card"
              onClick={() => {
                setRole("miembro");
                setStep(2);
              }}
            >
              <h3>Miembro</h3>
              <p>
                Explora comunidades, participa en conversaciones y aprende con
                personas reales.
              </p>
            </button>

            <button
              className="role-card"
              onClick={() => {
                setRole("creador");
                setStep(2);
              }}
            >
              <h3>Creador</h3>
              <p>
                Crea comunidades, comparte conocimiento y construye un espacio
                con propósito.
              </p>
            </button>
          </div>

          <p className="hint">
            ¿Ya tienes cuenta?{" "}
            <Link href="/login">Entrar</Link>
          </p>
        </section>
      )}

      {step === 2 && role && (
        <section className="register-step">
          <h1>
            Crear cuenta como{" "}
            <span className="accent">{role}</span>
          </h1>

          <form className="register-form" onSubmit={handleRegister}>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Contraseña</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <p className="error">{error}</p>
            )}

            <button className="button-primary" disabled={loading}>
              {loading ? "Creando cuenta…" : "Crear cuenta"}
            </button>

            <button
              type="button"
              className="back"
              onClick={() => setStep(1)}
            >
              ← Volver
            </button>
          </form>
        </section>
      )}
    </main>
  );
}



