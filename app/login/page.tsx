"use client";
import { tL } from "@/lib/languages";

import { supabase } from "@/lib/supabaseClient";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/context/LanguageContext";
import { sanitizeInput } from "@/lib/security-sanitizer";
import dynamic from "next/dynamic";

// 🚀 IMPORTACIÓN DINÁMICA (SSR False para evitar conflictos en Vercel)
const Turnstile = dynamic(
  () => import("@marsidev/react-turnstile").then((mod) => mod.Turnstile),
  { ssr: false },
);

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [welcomeMsg, setWelcomeMsg] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  const router = useRouter();
  const { lang, t } = useLang();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const processSuccessfulLogin = (data: any) => {
    const role = data.user?.user_metadata?.role || "miembro";
    const isSystemAdmin = email === "juancampos77774444@gmail.com";
    const roleTxt = isSystemAdmin ? "ADMIN SUPREMO" : role.toUpperCase();

    setWelcomeMsg(
      `${tL(lang, "BIENVENIDO", "WELCOME")}, ${roleTxt} ${isSystemAdmin ? "🛡️" : "⚡"}`,
    );

    setTimeout(() => {
      router.push("/explore");
      router.refresh();
    }, 1500);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (!captchaToken) {
      alert(
        tL(lang, "Completa el desafío de seguridad.", "Complete security challenge."),
      );
      setLoading(false);
      return;
    }

    try {
      // 1. 🛡️ VERIFICACIÓN DE CAPTCHA EN SERVIDOR
      // Siempre con la llave ANÓNIMA: es una verificación PRE-login. Si el navegador ya
      // tiene una sesión abierta, supabase-js adjuntaría el token del usuario (ES256) y la
      // función (verify_jwt legado, solo HS256) respondería 401
      // UNAUTHORIZED_UNSUPPORTED_TOKEN_ALGORITHM -> "Fallo de validación de bot".
      const { data: captchaData, error: captchaError } =
        await supabase.functions.invoke("verify-captcha", {
          body: { token: captchaToken },
          headers: {
            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          },
        });

      if (captchaError || !captchaData?.isValid) {
        setCaptchaToken(null);
        throw new Error(
          tL(lang, "Fallo de validación de bot.", "Bot validation failed."),
        );
      }

      // 2. 🕵️ SANITIZACIÓN Y HONEYPOT
      const emailCheck = sanitizeInput(email);
      if (emailCheck.threat) {
        await fetch("/api/v1/security/login-alert", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email }),
        });
        throw new Error("Acceso restringido por seguridad.");
      }

      // 3. 🟢 AUTENTICACIÓN
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailCheck.clean,
        password,
      });

      if (error)
        throw new Error(
          tL(lang, "Credenciales inválidas", "Invalid credentials"),
        );

      // 4. 🔍 GESTIÓN DE MFA (Multi-Factor Authentication)
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const hasVerifiedMFA = factors?.totp.some((f) => f.status === "verified");

      if (!hasVerifiedMFA) {
        router.push("/verify-mfa");
        setLoading(false);
        return;
      }

      const { data: mfaInfo } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (
        mfaInfo &&
        mfaInfo.currentLevel === "aal1" &&
        mfaInfo.nextLevel === "aal2"
      ) {
        setMfaRequired(true);
        setLoading(false);
        return;
      }

      processSuccessfulLogin(data);
    } catch (err: any) {
      alert(err.message || "Error de autenticación");
      setLoading(false);
      setCaptchaToken(null);
    }
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center px-6 overflow-hidden bg-transparent font-sans text-white">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -z-10 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[150px] animate-pulse" />

      <div className="w-full max-w-md bg-[#0a0a0a] border border-white/5 p-12 rounded-[50px] backdrop-blur-3xl shadow-2xl relative">
        {welcomeMsg && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/95 rounded-[50px] animate-in fade-in duration-700">
            <div className="text-center">
              <div className="text-4xl mb-4 animate-bounce">⚡</div>
              <h2 className="text-3xl font-black uppercase italic tracking-tighter text-blue-500">
                {welcomeMsg}
              </h2>
            </div>
          </div>
        )}

        <div className="text-center mb-12">
          <div className="inline-flex h-16 w-16 rounded-[22px] bg-blue-600 items-center justify-center mb-8 shadow-[0_0_40px_rgba(147,51,234,0.5)] transform hover:rotate-12 transition-transform duration-500">
            <span className="text-white font-black text-3xl italic">U</span>
          </div>
          <h1 className="text-4xl font-black tracking-tighter uppercase italic leading-none">
            {t.loginTitle}
          </h1>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 ml-2">
              {t.emailLabel}
            </label>
            <input
              type="email"
              required
              className="w-full bg-black border border-white/10 p-5 rounded-2xl outline-none focus:border-blue-600 transition-all text-white placeholder:text-gray-800 italic font-bold text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 ml-2">
              {t.passwordLabel}
            </label>
            <input
              type="password"
              required
              className="w-full bg-black border border-white/10 p-5 rounded-2xl outline-none focus:border-blue-600 transition-all text-white placeholder:text-gray-800 font-bold"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {/* 🛡️ CLOUDFLARE TURNSTILE WIDGET */}
          <div className="flex justify-center my-6 min-h-[65px] w-full">
            {isMounted && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? (
              <div className="scale-90 opacity-80 hover:opacity-100 transition-opacity">
                <Turnstile
                  siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
                  onSuccess={(token) => setCaptchaToken(token)}
                  onExpire={() => setCaptchaToken(null)}
                  options={{ theme: "dark" }}
                />
              </div>
            ) : (
              <div className="h-[65px]" />
            )}
          </div>

          <button
            disabled={loading || !captchaToken}
            className="w-full bg-blue-600 text-white font-black py-6 rounded-2xl hover:bg-blue-500 transition-all shadow-[0_0_30px_rgba(147,51,234,0.3)] disabled:opacity-30 uppercase text-[11px] tracking-[0.4em]"
          >
            {loading ? "..." : t.btnLogin}
          </button>
        </form>

        {mfaRequired && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/95 rounded-[50px] p-8 border border-red-500/20 animate-in zoom-in duration-300">
            <h3 className="text-white font-black uppercase tracking-widest text-lg mb-6 text-center">
              Protocolo 2FA
            </h3>
            <button
              type="button"
              onClick={() => router.push("/verify-mfa")}
              className="w-full bg-red-600/20 text-red-500 border border-red-500/50 py-4 rounded-xl font-black uppercase text-[10px]"
            >
              Ir a Verificación 2FA
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
