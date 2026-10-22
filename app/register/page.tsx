"use client";
import { tL } from "@/lib/languages";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "../context/LanguageContext"; // Cambiado para usar el contexto real
import { supabase } from "@/lib/supabaseClient";
import { ExistingSessionScreen, useExistingSession } from "@/components/ExistingSession";

export default function RegisterPage() {
  const router = useRouter();
  const { t, lang } = useLang(); // Usamos t y lang del contexto global
  const [step, setStep] = useState(1);
  const [selectedRole, setSelectedRole] = useState<"member" | "creator" | null>(
    null,
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  // Si ya hay sesión abierta, no mostramos el registro otra vez.
  const existingSession = useExistingSession();

  const handleSelectRole = (role: "member" | "creator") => {
    setSelectedRole(role);
    setStep(2);
  };

  const handleFinalRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });
      if (authError) throw authError;
      if (data.user) {
        // El perfil lo crea la base de datos al registrarse (como miembro; se vuelve creador al
        // fundar su comunidad). Lo primero es activar la verificación en dos pasos, como al
        // iniciar sesión: sin ella no se pueden tocar pagos ni comunidades.
        if (data.session) {
          router.push("/verify-mfa");
        } else {
          alert(
            tL(lang, "Te enviamos un correo para confirmar tu cuenta. Después inicia sesión.", "We sent you an email to confirm your account. Then sign in."),
          );
          router.push("/login");
        }
      }
    } catch (err: any) {
      alert(err.message || "Error");
    } finally {
      setLoading(false);
    }
  };

  if (existingSession.status !== "anon") {
    return <ExistingSessionScreen session={existingSession} />;
  }

  return (
    <main className="relative min-h-screen bg-transparent text-white flex flex-col items-center justify-center px-6 overflow-hidden font-sans">
      {/* --- INFRAESTRUCTURA DE ATMÓSFERA (LOS GRADIENTES QUE FALTABAN) --- */}
      <div className="absolute top-[-10%] left-[-10%] -z-0 h-[600px] w-[600px] rounded-full bg-blue-600/10 blur-[150px] animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] -z-0 h-[600px] w-[600px] rounded-full bg-indigo-600/10 blur-[150px] animate-pulse" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-0 h-full w-full bg-[url('/grid.svg')] opacity-10" />

      <div className="max-w-6xl w-full text-center space-y-20 relative z-10">
        {step === 1 ? (
          <div className="animate-in fade-in zoom-in-95 duration-1000">
            <div className="space-y-8 mb-20">
              <div className="inline-block px-6 py-2 border border-blue-500/30 rounded-full bg-blue-500/5 backdrop-blur-md">
                <span className="text-[11px] font-[1000] uppercase tracking-[0.6em] text-blue-400">
                  {tL(lang, "Crear cuenta · gratis", "Create account · free")}
                </span>
              </div>
              <h1 className="text-7xl md:text-9xl font-[1000] tracking-tighter italic uppercase leading-[0.85] transition-all">
                {tL(lang, "Crea tu cuenta", "Create your account")}
              </h1>
              <p className="text-gray-500 text-sm md:text-xl font-black uppercase tracking-[0.4em] opacity-60 max-w-2xl mx-auto">
                {tL(lang, "¿Qué quieres hacer?", "What do you want to do?")}
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 lg:gap-16">
              {/* ROL: MIEMBRO */}
              <button
                onClick={() => handleSelectRole("member")}
                className="group relative bg-[#070707] border border-white/5 p-16 rounded-[60px] text-left transition-all duration-700 hover:border-blue-500/40 hover:bg-blue-600/[0.03] shadow-2xl active:scale-[0.98]"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-600/0 to-blue-600/[0.02] rounded-[60px] opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="text-6xl mb-12 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
                  👤
                </div>
                <h2 className="text-5xl font-[1000] mb-6 uppercase italic tracking-tighter leading-none group-hover:text-blue-400 transition-colors">
                  {tL(lang, "Quiero aprender", "I want to learn")}
                </h2>
                <p className="text-gray-500 group-hover:text-gray-300 leading-relaxed font-bold uppercase text-[12px] tracking-widest transition-colors">
                  {tL(lang, "Entra a comunidades, mira clases y recursos, y participa con otros.", "Join communities, watch classes and resources, and take part with others.")}
                </p>
                <div className="mt-8 h-1 w-0 bg-blue-500 group-hover:w-full transition-all duration-700" />
              </button>

              {/* ROL: CREADOR */}
              <button
                onClick={() => handleSelectRole("creator")}
                className="group relative bg-[#070707] border border-white/5 p-16 rounded-[60px] text-left transition-all duration-700 hover:border-indigo-500/40 hover:bg-indigo-600/[0.03] shadow-2xl active:scale-[0.98]"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/0 to-indigo-600/[0.02] rounded-[60px] opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="text-6xl mb-12 group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-500">
                  🚀
                </div>
                <h2 className="text-5xl font-[1000] mb-6 uppercase italic tracking-tighter leading-none group-hover:text-indigo-400 transition-colors">
                  {tL(lang, "Quiero crear mi comunidad", "I want to create my community")}
                </h2>
                <p className="text-gray-500 group-hover:text-gray-300 leading-relaxed font-bold uppercase text-[12px] tracking-widest transition-colors">
                  {tL(lang, "Funda tu comunidad gratis, sube tus recursos y vende tus clases.", "Found your community for free, upload your resources and sell your classes.")}
                </p>
                <div className="mt-8 h-1 w-0 bg-indigo-500 group-hover:w-full transition-all duration-700" />
              </button>
            </div>
          </div>
        ) : (
          /* PASO 2: FORMULARIO INTEGRADO (ALTA FIDELIDAD) */
          <div className="max-w-lg mx-auto bg-[#080808] border border-white/10 p-16 rounded-[50px] shadow-[0_0_100px_rgba(0,0,0,1)] animate-in slide-in-from-bottom-12 duration-700 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />

            <h2 className="text-4xl font-[1000] italic uppercase tracking-tighter mb-12 text-blue-500">
              {selectedRole === "creator" ? tL(lang, "Crear mi comunidad", "Create my community") : tL(lang, "Crear mi cuenta", "Create my account")}
            </h2>

            <form onSubmit={handleFinalRegister} className="space-y-6">
              <div className="space-y-2 text-left">
                <label className="text-[9px] font-black text-gray-600 uppercase tracking-[0.3em] ml-4">
                  {tL(lang, "Correo", "Email")}
                </label>
                <input
                  type="email"
                  placeholder={tL(lang, "tu@correo.com", "you@email.com")}
                  className="w-full bg-black border border-white/5 p-6 rounded-3xl text-sm font-bold focus:border-blue-500 outline-none transition-all placeholder:opacity-30"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2 text-left">
                <label className="text-[9px] font-black text-gray-600 uppercase tracking-[0.3em] ml-4">
                  {tL(lang, "Contraseña", "Password")}
                </label>
                <input
                  type="password"
                  placeholder="********"
                  className="w-full bg-black border border-white/5 p-6 rounded-3xl text-sm font-bold focus:border-blue-500 outline-none transition-all placeholder:opacity-30"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-6 bg-blue-600 rounded-3xl font-[1000] text-[11px] tracking-[0.6em] uppercase hover:bg-white hover:text-black transition-all shadow-xl shadow-blue-600/10 active:scale-[0.95]"
              >
                {loading
                  ? ". . ."
                  : tL(lang, "Crear mi cuenta", "Create my account")}
              </button>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-8 text-[10px] font-black text-gray-600 hover:text-white uppercase tracking-[0.4em] transition-colors"
              >
                {tL(lang, "← Volver", "← Back")}
              </button>
            </form>
          </div>
        )}
      </div>
    </main>
  );
}
