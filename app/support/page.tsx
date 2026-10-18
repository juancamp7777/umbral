"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import Link from "next/link";

export default function SupportPage() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);

    const formData = new FormData(e.currentTarget);

    // 🛡️ ENVIANDO A LA ADUANA PARA FILTRADO DE INYECCIONES
    const response = await fetch("/api/v1/support", {
      method: "POST",
      body: JSON.stringify({
        user_id: user.id,
        subject: formData.get("subject"),
        message: formData.get("message"),
      }),
    });

    setLoading(false);

    if (response.ok) {
      setSent(true);
    } else {
      // Si la API detecta un ataque o hay error, lanzamos este mensaje genérico
      alert("Protocol Error: Connection unstable. Please try again.");
    }
  };

  return (
    <main className="min-h-screen bg-transparent text-white p-6 md:p-12 lg:p-20 flex flex-col items-center relative overflow-hidden font-sans selection:bg-blue-600/30">
      {/* EFECTOS DE FONDO (LUJO SOBERANO) */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[2px] bg-gradient-to-r from-transparent via-blue-500/80 to-transparent animate-pulse" />
        <div className="absolute top-[-150px] left-1/2 -translate-x-1/2 h-[600px] w-[600px] rounded-full bg-blue-600/10 blur-[180px]" />
      </div>

      <div className="max-w-7xl w-full relative z-10">
        {/* HEADER BRUTALISTA */}
        <header className="mb-24 border-l-[6px] border-blue-600 pl-8 animate-in fade-in slide-in-from-left duration-1000">
          <Link
            href="/"
            className="text-[11px] font-black text-blue-500 uppercase tracking-[0.6em] mb-6 block hover:text-white transition-all italic hover:translate-x-1"
          >
            ← {lang === "es" ? "VOLVER AL UMBRAL" : "BACK TO THRESHOLD"}
          </Link>
          <h1 className="text-7xl md:text-9xl font-black uppercase italic tracking-tighter leading-[0.85] text-white">
            {t.supportTitle}
          </h1>
          <p className="text-gray-600 text-[12px] font-bold uppercase tracking-[0.5em] mt-5 italic max-w-xl opacity-90">
            {t.supportSub}
          </p>
        </header>

        {/* NODOS DE CONTACTO (ESTILO INFRAESTRUCTURA) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-20 animate-in fade-in slide-in-from-bottom duration-1000">
          <a
            href="mailto:umbral.communities@gmail.com"
            className="group p-[1px] rounded-[30px] bg-gradient-to-b from-white/10 to-transparent hover:from-blue-600 transition-all duration-700"
          >
            <div className="bg-[#0a0a0a] p-10 rounded-[29px] border border-white/5 h-full relative overflow-hidden">
              <span className="text-[9px] font-black text-blue-500 uppercase tracking-[0.4em] italic block mb-2">
                Email Protocol
              </span>
              <p className="text-2xl font-black text-gray-400 group-hover:text-white transition-colors italic tracking-tight">
                umbral.communities@gmail.com
              </p>
            </div>
          </a>

          <a
            href="https://t.me/umbral_network"
            target="_blank"
            className="group p-[1px] rounded-[30px] bg-gradient-to-b from-white/10 to-transparent hover:from-blue-600 transition-all duration-700"
          >
            <div className="bg-[#0a0a0a] p-10 rounded-[29px] border border-white/5 h-full relative overflow-hidden">
              <span className="text-[9px] font-black text-blue-500 uppercase tracking-[0.4em] italic block mb-2">
                Telegram Node
              </span>
              <p className="text-2xl font-black text-gray-400 group-hover:text-white transition-colors italic tracking-tight">
                @umbral_network
              </p>
            </div>
          </a>
        </div>

        {/* FORMULARIO O ÉXITO */}
        {!sent ? (
          <form
            onSubmit={handleSubmit}
            className="space-y-10 bg-[#0a0a0a] p-12 md:p-16 rounded-[48px] border border-white/5 shadow-2xl relative"
          >
            <div className="absolute top-0 right-10 -translate-y-1/2 bg-blue-600 px-4 py-1 rounded-full text-[8px] font-black tracking-widest uppercase italic">
              Secure Channel
            </div>

            <div className="grid md:grid-cols-2 gap-10">
              <div className="space-y-4">
                <label className="text-[11px] font-black uppercase text-blue-500 tracking-[0.5em] block italic">
                  {t.supportSubject}
                </label>
                <input
                  name="subject"
                  required
                  className="w-full bg-black border border-white/10 rounded-2xl p-6 text-sm focus:border-blue-500 outline-none transition-all italic"
                  placeholder="Ej: Error en pago / Sincronía"
                />
              </div>
              <div className="space-y-4">
                <label className="text-[11px] font-black uppercase text-blue-500 tracking-[0.5em] block italic">
                  Node Identifier
                </label>
                <input
                  value={user?.id || "UNAUTHORIZED"}
                  readOnly
                  className="w-full bg-black/50 border border-white/5 text-gray-700 rounded-2xl p-6 text-[10px] font-mono tracking-widest outline-none cursor-not-allowed italic"
                />
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-[11px] font-black uppercase text-blue-500 tracking-[0.5em] block italic">
                {t.supportMessage}
              </label>
              <textarea
                name="message"
                required
                rows={8}
                className="w-full bg-black border border-white/10 rounded-3xl p-6 text-sm focus:border-blue-500 outline-none transition-all resize-none italic"
                placeholder={
                  lang === "es"
                    ? "Describe la anomalía detectada..."
                    : "Describe the anomaly..."
                }
              />
            </div>

            <button
              disabled={loading}
              className="w-full h-20 bg-white text-black rounded-2xl font-black text-[12px] uppercase tracking-[0.6em] hover:bg-blue-600 hover:text-white transition-all shadow-xl shadow-blue-900/10 italic"
            >
              {loading ? "SINC..." : t.supportBtn}
            </button>
          </form>
        ) : (
          <div className="bg-[#0a0a0a] border-2 border-blue-600/30 p-24 rounded-[48px] text-center shadow-2xl animate-in zoom-in duration-500">
            <div className="text-6xl mb-10">📡</div>
            <p className="text-blue-400 font-black uppercase tracking-[0.5em] text-sm italic">
              {t.supportSuccess}
            </p>
            <button
              onClick={() => setSent(false)}
              className="mt-12 text-[10px] font-black text-gray-500 hover:text-white uppercase tracking-[0.3em] transition-colors italic"
            >
              {lang === "es" ? "ENVIAR OTRO REPORTE" : "SEND ANOTHER REPORT"}
            </button>
          </div>
        )}
      </div>

      {/* FOOTER OPERATIVO */}
      <footer className="w-full max-w-7xl mt-24 py-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
        <p className="text-[9px] text-gray-700 font-black uppercase tracking-[0.4em] italic order-2 md:order-1">
          © 2026 Umbral Command Center.
        </p>
        <p className="text-[10px] text-white font-black uppercase tracking-[0.5em] italic order-1 md:order-2">
          Operated by JUAN SEBASTIAN CAMPOS MALAVER
        </p>
      </footer>
    </main>
  );
}
