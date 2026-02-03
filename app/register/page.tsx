"use client";

import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useLang } from "../context/LanguageContext";

type Role = "member" | "creator";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLang();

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
      {/* ───────── STEP 1 ───────── */}
      {step === 1 && (
        <section className="register-step">
          <h1>{t.registerTitle}</h1>
          <p className="subtitle">{t.registerSubtitle}</p>

          <div className="role-grid">
            <button
              className="role-card"
              onClick={() => {
                setRole("member");
                setStep(2);
              }}
            >
              <h3>{t.memberTitle}</h3>
              <p>{t.memberDesc}</p>
            </button>

            <button
              className="role-card"
              onClick={() => {
                setRole("creator");
                setStep(2);
              }}
            >
              <h3>{t.creatorTitle}</h3>
              <p>{t.creatorDesc}</p>
            </button>
          </div>

          <p className="hint">
            {t.loginSubtitle}{" "}
            <Link href="/login">{t.login}</Link>
          </p>
        </section>
      )}

      {/* ───────── STEP 2 ───────── */}
      {step === 2 && role && (
        <section className="register-step">
          <h1>
            {t.registerButton}{" "}
            <span className="accent">
              {role === "member" ? t.memberTitle : t.creatorTitle}
            </span>
          </h1>

          <form className="register-form" onSubmit={handleRegister}>
            <div className="form-group">
              <label>{t.email}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>{t.password}</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && <p className="error">{error}</p>}

            <button className="button-primary" disabled={loading}>
              {loading ? "…" : t.registerButton}
            </button>

            <button
              type="button"
              className="back"
              onClick={() => setStep(1)}
            >
              ← {t.explore}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
