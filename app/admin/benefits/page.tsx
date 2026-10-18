"use client";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext"; // Importación necesaria
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function BenefitsPage() {
  const { t, lang } = useLang(); // Extraemos 'lang' aquí
  const { user, isLoading } = useAuth(); // Obtenemos el usuario
  const [membersCount, setMembersCount] = useState(0);

  // Efecto para cargar los miembros reales y activar el botón
  useEffect(() => {
    async function loadMembers() {
      if (!user) return;
      const { count } = await supabase
        .from("subscriptions")
        .select("*", { count: "exact", head: true })
        .eq("status", "active");
      setMembersCount(count || 0);
    }
    if (!isLoading) loadMembers();
  }, [user, isLoading]);
  // Función de Ejecución de Retiro
  async function handleWithdrawalRequest() {
    if (membersCount < 100) return;

    try {
      const { error } = await supabase.from("payout_requests").insert([
        {
          creator_id: user.id,
          amount: 100,
          status: "PENDING",
          members_verified: membersCount,
        },
      ]);

      if (error) throw error;
      alert(
        lang === "es"
          ? "SOLICITUD ENVIADA AL BÚNKER SUPREMO"
          : "REQUEST SENT TO SUPREME BUNKER",
      );
    } catch (err) {
      console.error("VAULT ERROR:", err);
    }
  }

  return (
    <main className="min-h-screen bg-transparent text-white p-8 md:p-20 relative overflow-hidden">
      {/* Resplandor Esmeralda de fondo */}
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-emerald-500/10 blur-[120px]" />

      <header className="mb-20 border-l-4 border-emerald-500 pl-8">
        <h1 className="text-5xl md:text-6xl font-[1000] uppercase italic tracking-tighter">
          {t.benefitsTitle}
        </h1>
        <p className="text-emerald-500/60 text-[10px] font-black uppercase tracking-[0.4em] mt-4">
          {t.benefitsSub}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl">
        {/* TARJETA DE BONO 100 */}
        <div className="bg-gradient-to-br from-[#0a0a0a] to-[#0f1a15] border border-emerald-500/20 p-10 rounded-[40px] shadow-2xl group hover:border-emerald-500/50 transition-all">
          <div className="w-12 h-12 bg-emerald-500/20 rounded-2xl flex items-center justify-center mb-6 text-emerald-500 font-black">
            100
          </div>
          <h3 className="text-2xl font-black uppercase italic mb-4">
            {t.benefit1Title}
          </h3>
          <p className="text-gray-500 text-xs font-bold leading-relaxed uppercase tracking-widest">
            {t.benefit1Desc}
          </p>
          <div className="mt-8 pt-8 border-t border-white/5">
            <span className="text-3xl font-[1000] text-emerald-500">
              $100.00 USD
            </span>
          </div>
        </div>

        {/* TARJETA DE COMISIÓN 500 */}
        <div className="bg-gradient-to-br from-[#0a0a0a] to-[#1a1a0f] border border-yellow-500/20 p-10 rounded-[40px] shadow-2xl group hover:border-yellow-500/50 transition-all">
          <div className="w-12 h-12 bg-yellow-500/20 rounded-2xl flex items-center justify-center mb-6 text-yellow-500 font-black">
            500
          </div>
          <h3 className="text-2xl font-black uppercase italic mb-4">
            {t.benefit2Title}
          </h3>
          <p className="text-gray-500 text-xs font-bold leading-relaxed uppercase tracking-widest">
            {t.benefit2Desc}
          </p>
          <div className="mt-8 pt-8 border-t border-white/5">
            <span className="text-3xl font-[1000] text-yellow-500">3% FEE</span>
          </div>
        </div>
      </div>

      {/* NODO DE RETIRO (1% CANON) */}
      <section className="mt-16 p-12 bg-[#0a0a0a] border border-emerald-500/20 rounded-[50px] relative overflow-hidden group shadow-2xl animate-in fade-in slide-in-from-bottom duration-1000 max-w-5xl">
        <div className="flex flex-col md:flex-row justify-between items-center gap-8 relative z-10">
          <div className="space-y-4">
            <h3 className="text-emerald-500 text-[10px] font-black uppercase tracking-[0.6em] italic">
              {lang === "es"
                ? "LIQUIDEZ DISPONIBLE (1% CANON)"
                : "AVAILABLE LIQUIDITY (1% FEE)"}
            </h3>
            <div className="flex items-baseline gap-4">
              <p className="text-7xl font-[1000] italic tracking-tighter text-white">
                ${(membersCount >= 100 ? 100 : 0).toLocaleString()}
              </p>
              <span className="text-xl text-emerald-900 font-black uppercase italic tracking-widest">
                USD
              </span>
            </div>
            <p className="text-[9px] text-gray-600 font-black uppercase tracking-widest max-w-sm italic leading-relaxed">
              {lang === "es"
                ? "Fondo de recompensa activado por expansión real. Basado en el 1% del tributo de 100 miembros verificados."
                : "Reward fund activated by real expansion. Based on 1% tribute from 100 verified members."}
            </p>
          </div>

          {/* BOTÓN CON ESTRATEGIA MATRIX DESBLOQUEADA */}
          <button
            onClick={handleWithdrawalRequest} // <--- AGREGA ESTA LÍNEA EXACTAMENTE AQUÍ
            disabled={membersCount < 100}
            className={`px-16 py-8 rounded-3xl font-[1000] uppercase tracking-[0.5em] text-[11px] transition-all duration-300 shadow-2xl relative overflow-hidden border-2 ${
              membersCount >= 100
                ? "matrix-active-node cursor-pointer scale-105"
                : "bg-white/5 text-gray-800 cursor-not-allowed border-white/5 opacity-50"
            }`}
          >
            {/* LEYENDA TÉCNICA (SOLO SI ESTÁ ACTIVO) */}
            {membersCount >= 100 && (
              <span className="absolute top-1 left-1 text-[6px] font-mono opacity-40 animate-pulse">
                AUTH_SIG: 0x100_VERIFIED
              </span>
            )}

            <span className="relative z-10">
              {membersCount >= 100
                ? lang === "es"
                  ? "EJECUTAR RETIRO"
                  : "EXECUTE WITHDRAWAL"
                : lang === "es"
                  ? "NODO BLOQUEADO"
                  : "NODE LOCKED"}
            </span>
          </button>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-500/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-[4000ms] ease-in-out" />
      </section>

      <footer className="mt-20 max-w-2xl">
        <p className="text-[9px] font-mono text-gray-600 uppercase tracking-widest leading-loose">
          {t.benefitsNote}
        </p>
      </footer>
    </main>
  );
}
