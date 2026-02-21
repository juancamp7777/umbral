"use client";
import { supabase } from "@/lib/supabaseClient";
import { useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) alert(error.message);
    else alert("¡Revisa tu correo para entrar!");
    setLoading(false);
  };

  return (
    <main className="relative min-h-[90vh] flex items-center justify-center px-6 overflow-hidden">
      {/* Resplandor de fondo */}
      <div className="absolute top-1/2 left-1/2 -z-10 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/20 blur-[100px]" />

      <div className="w-full max-w-md bg-white/5 border border-white/10 p-10 rounded-[40px] backdrop-blur-xl shadow-2xl">
        <div className="text-center mb-10">
          <div className="inline-flex h-12 w-12 rounded-2xl bg-blue-600 items-center justify-center mb-4 shadow-lg shadow-blue-600/30">
            <span className="text-white font-black text-xl">U</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight">
            Bienvenido a Umbral
          </h1>
          <p className="text-gray-400 mt-2">
            Entra sin contraseñas, directo a tu correo.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-gray-500 ml-2">
              Email
            </label>
            <input
              type="email"
              required
              className="w-full bg-black border border-white/10 p-4 rounded-2xl outline-none focus:border-blue-600 transition-all text-white placeholder:text-gray-700"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button
            disabled={loading}
            className="w-full bg-white text-black font-black py-4 rounded-2xl hover:bg-gray-200 transition-all shadow-xl active:scale-95 disabled:opacity-50"
          >
            {loading ? "Enviando..." : "Enviar enlace mágico"}
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-8">
          Al entrar, aceptas que el conocimiento real es la mejor inversión.
        </p>
      </div>
    </main>
  );
}
