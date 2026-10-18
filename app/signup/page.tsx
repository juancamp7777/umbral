"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignUpPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("miembro"); // 'miembro' o 'creador'
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          role: role,
          display_name: email.split("@")[0],
        },
      },
    });

    if (error) {
      alert("Error: " + error.message);
    } else {
      alert(
        "¡Cuenta creada! Revisa tu email para confirmar y luego inicia sesión.",
      );
      router.push("/login");
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-transparent text-white flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-[#0a0a0a] border border-white/10 p-10 rounded-[40px] shadow-2xl">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-black uppercase italic tracking-tighter">
            Únete al Umbral
          </h1>
          <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest mt-2">
            Elige tu destino
          </p>
        </div>

        <form onSubmit={handleSignUp} className="space-y-6">
          {/* SELECCIÓN DE RANGO VISUAL */}
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setRole("miembro")}
              className={`p-4 rounded-2xl border transition-all flex flex-col items-center gap-2 ${
                role === "miembro"
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-white/5 bg-black"
              }`}
            >
              <span className="text-2xl">⚡</span>
              <span className="text-[10px] font-black uppercase tracking-widest">
                Miembro
              </span>
            </button>
            <button
              type="button"
              onClick={() => setRole("creador")}
              className={`p-4 rounded-2xl border transition-all flex flex-col items-center gap-2 ${
                role === "creador"
                  ? "border-yellow-500 bg-yellow-500/10"
                  : "border-white/5 bg-black"
              }`}
            >
              <span className="text-2xl">💎</span>
              <span className="text-[10px] font-black uppercase tracking-widest">
                Creador
              </span>
            </button>
          </div>

          <div className="space-y-4">
            <input
              type="email"
              placeholder="Email"
              className="w-full bg-black border border-white/5 p-4 rounded-2xl outline-none focus:border-blue-600 transition-all text-sm italic"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Contraseña"
              className="w-full bg-black border border-white/5 p-4 rounded-2xl outline-none focus:border-blue-600 transition-all text-sm"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            disabled={loading}
            className="w-full bg-white text-black py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 hover:text-white transition-all shadow-xl"
          >
            {loading ? "CREANDO..." : "REGISTRARME"}
          </button>
        </form>

        <p className="mt-8 text-center text-[10px] text-gray-600 uppercase font-bold tracking-widest">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="text-blue-500">
            Loguéate
          </Link>
        </p>
      </div>
    </main>
  );
}
