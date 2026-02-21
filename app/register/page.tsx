"use client";

import { useRouter } from "next/navigation";
import { useLang } from "@/context/LanguageContext";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLang();

  const handleSelectRole = (role: "member" | "creator") => {
    // Guardamos la intención y mandamos al login
    localStorage.setItem("selected_role", role);
    router.push("/login");
  };

  return (
    <main className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center px-6">
      <div className="max-w-4xl w-full text-center space-y-12">
        <div className="space-y-4">
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter italic">
            ¿Cómo quieres entrar a Umbral?
          </h1>
          <p className="text-gray-400 text-lg">
            Elige el rol que mejor representa tu intención.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Tarjeta Miembro */}
          <button
            onClick={() => handleSelectRole("member")}
            className="group bg-white/[0.02] border border-white/10 p-10 rounded-[40px] text-left hover:bg-blue-600 transition-all duration-500 hover:scale-105"
          >
            <div className="text-4xl mb-6 group-hover:scale-110 transition-transform">
              👤
            </div>
            <h2 className="text-3xl font-black mb-4">Miembro</h2>
            <p className="text-gray-400 group-hover:text-white/80 leading-relaxed">
              Explora comunidades, participa y aprende con personas reales.
            </p>
          </button>

          {/* Tarjeta Creador */}
          <button
            onClick={() => handleSelectRole("creator")}
            className="group bg-white/[0.02] border border-white/10 p-10 rounded-[40px] text-left hover:bg-indigo-600 transition-all duration-500 hover:scale-105"
          >
            <div className="text-4xl mb-6 group-hover:scale-110 transition-transform">
              🚀
            </div>
            <h2 className="text-3xl font-black mb-4">Creador</h2>
            <p className="text-gray-400 group-hover:text-white/80 leading-relaxed">
              Crea comunidades y comparte conocimiento con propósito.
            </p>
          </button>
        </div>

        <p className="text-gray-500">
          ¿Ya tienes cuenta?{" "}
          <button
            onClick={() => router.push("/login")}
            className="text-white font-bold underline"
          >
            Entrar
          </button>
        </p>
      </div>
    </main>
  );
}
