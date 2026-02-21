"use client";

import { supabase } from "@/lib/supabaseClient";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(""); // Nueva columna para contraseña
  const [loading, setLoading] = useState(false);
  const [welcomeMsg, setWelcomeMsg] = useState(""); // Estado para el mensaje de bienvenida
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // CAMBIO CLAVE: De OTP a Password para mayor estabilidad
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert("Acceso denegado: " + error.message);
      setLoading(false);
    } else {
      const role = data.user?.user_metadata?.role || "miembro";
      setWelcomeMsg(
        `Bienvenido, ${role.toUpperCase()} ${role === "creador" ? "💎" : "⚡"}`,
      );
      // Lógica de bienvenida según el email o metadata
      const isSystemAdmin = email === "tu-email-admin@gmail.com"; // Ajusta esto a tu email
      const msg = isSystemAdmin
        ? "Bienvenido, ADMIN 👋"
        : "Bienvenido, MIEMBRO 👋";
      setWelcomeMsg(msg);

      // Esperamos un segundo para que veas el mensaje y redirigimos
      setTimeout(() => {
        router.push("/explore");
        router.refresh();
      }, 1500);
    }
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center px-6 overflow-hidden bg-[#050505]">
      {/* Resplandor de fondo mejorado */}
      <div className="absolute top-1/2 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[120px]" />

      <div className="w-full max-w-md bg-white/[0.02] border border-white/10 p-10 rounded-[40px] backdrop-blur-3xl shadow-2xl relative">
        {/* Mensaje de bienvenida flotante */}
        {welcomeMsg && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/90 rounded-[40px] animate-in fade-in duration-500">
            <div className="text-center">
              <span className="text-5xl block mb-4 animate-bounce">👋</span>
              <h2 className="text-2xl font-black uppercase italic tracking-tighter text-blue-500">
                {welcomeMsg}
              </h2>
              <p className="text-gray-500 text-[10px] uppercase tracking-widest mt-2">
                Sincronizando Umbral...
              </p>
            </div>
          </div>
        )}

        <div className="text-center mb-10">
          <div className="inline-flex h-14 w-14 rounded-2xl bg-blue-600 items-center justify-center mb-6 shadow-[0_0_30px_rgba(37,99,235,0.4)]">
            <span className="text-white font-black text-2xl italic">U</span>
          </div>
          <h1 className="text-4xl font-black tracking-tighter uppercase italic text-white">
            UMBRAL
          </h1>
          <p className="text-gray-500 mt-2 text-xs font-bold uppercase tracking-[0.2em]">
            Identificación Requerida
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 ml-2">
              Email de Autoridad
            </label>
            <input
              type="email"
              required
              className="w-full bg-black border border-white/5 p-4 rounded-2xl outline-none focus:border-blue-600 transition-all text-white placeholder:text-gray-800 italic"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 ml-2">
              Contraseña
            </label>
            <input
              type="password"
              required
              className="w-full bg-black border border-white/5 p-4 rounded-2xl outline-none focus:border-blue-600 transition-all text-white placeholder:text-gray-800"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            disabled={loading}
            className="w-full bg-blue-600 text-white font-black py-5 rounded-2xl hover:bg-blue-400 transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] active:scale-95 disabled:opacity-50 uppercase text-[10px] tracking-[0.3em]"
          >
            {loading ? "Verificando..." : "Acceder al Umbral"}
          </button>
        </form>

        <p className="text-center text-[9px] font-bold text-gray-700 mt-10 uppercase tracking-widest leading-relaxed">
          El conocimiento real no se envía por correo,
          <br /> se protege con una clave.
        </p>
      </div>
    </main>
  );
}
