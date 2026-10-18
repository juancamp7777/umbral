"use client";
import { useState, useEffect } from "react";
import ExecutionScore from "@/components/ExecutionScore"; // Ajusta la ruta si es necesario
import { useAuth } from "../context/AuthContext";
import { useLang } from "../context/LanguageContext";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";

// --- COMPONENTE DE TARJETA TÉCNICA (ALTA DENSIDAD) ---
function StatCard({
  title,
  value,
  detail,
  color = "blue",
}: {
  title: string;
  value: any;
  detail: string;
  color?: "blue" | "emerald" | "red";
}) {
  const colors = {
    blue: "border-blue-500/20 text-blue-500 shadow-[0_0_20px_rgba(147,51,234,0.05)]",
    emerald:
      "border-emerald-500/20 text-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.05)]",
    red: "border-red-500/20 text-red-500 shadow-[0_0_20px_rgba(220,38,38,0.05)]",
  };

  return (
    <div
      className={`bg-[#0a0a0a] border ${colors[color]} p-8 rounded-[30px] transition-all hover:scale-[1.02] hover:bg-[#0c0c0c] group`}
    >
      <p className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-600 mb-2 group-hover:text-gray-400 transition-colors">
        {title}
      </p>
      <p className="text-4xl font-[1000] italic tracking-tighter">{value}</p>
      <div className="mt-4 flex items-center gap-2">
        <div className={`w-1 h-1 rounded-full bg-current animate-pulse`} />
        <p className="text-[8px] font-mono text-gray-700 uppercase tracking-widest">
          {detail}
        </p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, isAdmin, isLoading } = useAuth();
  const { lang } = useLang();
  const [stats, setStats] = useState<{ totalLikes: number } | null>(null);

  useEffect(() => {
    if (user) {
      supabase
        .from("profiles")
        .select("total_likes")
        .eq("id", user.id)
        .single()
        .then(({ data }: { data: any }) => {
          // <--- AQUÍ agregamos el tipo          if (data) setStats({ totalLikes: data.total_likes || 0 });
        });
    }
  }, [user]);
  // --- FIN DE LA INYECCIÓN ---
  // ESTADOS DE CONTROL DE INFRAESTRUCTURA
  const [hasAcceptedRitual, setHasAcceptedRitual] = useState(false);
  const [membersCount, setMembersCount] = useState(0);
  const [projectedLoss, setProjectedLoss] = useState(0);
  const [balance, setBalance] = useState<any>(null);
  const [sysStatus, setSysStatus] = useState("OPERATIONAL");

  const goal = 100;
  const pricePerMember = 29;

  useEffect(() => {
    async function loadRealData() {
      if (!user) return;
      try {
        // 1. CARGAR MIEMBROS (Sincronía simplificada para evitar Error 406)
        const { count, error: countErr } = await supabase
          .from("subscriptions")
          .select("*", { count: "exact", head: true })
          .eq("status", "active");

        if (countErr) throw countErr;
        const realCount = count || 0;
        setMembersCount(realCount);

        // 2. CÁLCULO DE PÉRDIDA (Wealth Leakage)
        const totalPotential = goal * pricePerMember * 0.95;
        const currentEarning = realCount * pricePerMember * 0.95;
        setProjectedLoss(totalPotential - currentEarning);

        // 3. BALANCE FINANCIERO (Uso de maybeSingle para estabilidad)
        const { data: b, error: ballErr } = await supabase
          .from("creator_balances")
          .select("*")
          .eq("creator_id", user.id)
          .maybeSingle();

        if (ballErr) throw ballErr;
        setBalance(b);
      } catch (err) {
        console.error("CRITICAL NODE ERROR:", err);
        setSysStatus("ANOMALY DETECTED");
      }
    }

    if (!isLoading && user) {
      loadRealData();
    }
  }, [user, isLoading]);

  // --- RITUAL DE VINCULACIÓN (ESTÉTICA DOMINANTE) ---
  if (!hasAcceptedRitual && !isLoading) {
    return (
      <div className="fixed inset-0 z-[200] bg-black flex items-center justify-center p-6 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/10 via-black to-black opacity-60" />
        <div className="relative max-w-xl w-full space-y-12 animate-in fade-in zoom-in duration-1000">
          <header className="text-center space-y-6">
            <div className="h-24 w-24 bg-blue-600 mx-auto rounded-3xl flex items-center justify-center animate-bounce shadow-[0_0_60px_rgba(147,51,234,0.4)] rotate-12 transition-transform">
              <span className="text-white font-[1000] text-5xl italic">U</span>
            </div>
            <h2 className="text-5xl font-black uppercase italic tracking-tighter bg-gradient-to-b from-white to-gray-600 bg-clip-text text-transparent">
              {lang === "es" ? "Vínculo de Identidad" : "Identity Bond"}
            </h2>
          </header>

          <div className="space-y-6 border-y border-white/5 py-10 text-[10px] md:text-[11px] font-black uppercase tracking-[0.3em] leading-loose text-gray-500 italic">
            <p className="flex gap-4 animate-in slide-in-from-left duration-500 delay-200">
              <span className="text-blue-500">01.</span>{" "}
              {lang === "es"
                ? "Mi autoridad en la red depende de mi expansión constante."
                : "My authority depends on constant expansion."}
            </p>
            <p className="flex gap-4 animate-in slide-in-from-left duration-500 delay-300">
              <span className="text-blue-500">02.</span>{" "}
              {lang === "es"
                ? "Acepto el tributo del 5% como mantenimiento de la matriz."
                : "I accept the 5% tribute as matrix maintenance."}
            </p>
            <p className="flex gap-4 animate-in slide-in-from-left duration-500 delay-400">
              <span className="text-blue-500">03.</span>{" "}
              {lang === "es"
                ? "El capital no reclamado se disolverá si el umbral no es alcanzado."
                : "Unclaimed capital dissolves if threshold is not met."}
            </p>
          </div>

          <button
            onClick={() => setHasAcceptedRitual(true)}
            className="w-full bg-white text-black py-7 rounded-2xl font-[1000] uppercase tracking-[0.7em] text-[11px] hover:bg-blue-600 hover:text-white transition-all duration-700 active:scale-95 shadow-[0_20px_50px_rgba(255,255,255,0.1)]"
          >
            {lang === "es" ? "ASUMO EL CÓDIGO" : "I ASSUME THE CODE"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-transparent text-white pt-32 pb-20 px-6 font-sans selection:bg-blue-600/30">
      <div className="max-w-6xl mx-auto space-y-16">
        {/* --- HEADER DE ESTADO --- */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-white/5 pb-10">
          <div>
            <h1 className="text-xs font-black text-blue-500 uppercase tracking-[0.5em] mb-2 italic">
              Creator Command Node
            </h1>
            <p className="text-4xl font-[1000] italic tracking-tighter uppercase">
              {lang === "es" ? "Dashboard de Autoridad" : "Authority Dashboard"}
            </p>
          </div>
          <div className="px-6 py-2 border border-white/10 rounded-full bg-white/5">
            <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">
              System Status:{" "}
              <span
                className={
                  sysStatus === "OPERATIONAL"
                    ? "text-emerald-500"
                    : "text-red-500"
                }
              >
                {sysStatus}
              </span>
            </p>
          </div>
        </div>
        {/* 🏆 AQUÍ QUEDA PERFECTO: Ancho completo y máxima visibilidad */}
        <section className="animate-in fade-in slide-in-from-top-10 duration-1000">
          {user && <ExecutionScore userId={user.id} />}
        </section>
        {/* --- BÓVEDA DE PÉRDIDA (URGENCIA AGRESIVA) --- */}
        <section className="relative overflow-hidden bg-[#0a0a0a] border border-red-900/30 p-10 md:p-14 rounded-[60px] group transition-all hover:border-red-600/50 shadow-2xl">
          <div className="absolute top-0 right-0 p-8 flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]"></span>
            </span>
            <span className="text-[10px] font-black text-red-600 tracking-[0.5em] uppercase italic">
              Leakage Active
            </span>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-end gap-12 relative z-10">
            <div className="space-y-4">
              <h3 className="text-gray-600 text-[12px] font-black uppercase tracking-[0.5em] italic">
                {lang === "es" ? "Capital No Reclamado" : "Unclaimed Capital"}
              </h3>
              <div className="flex items-baseline gap-3">
                <span className="text-7xl md:text-9xl font-[1000] text-red-600 italic tracking-tighter animate-pulse">
                  -${projectedLoss.toLocaleString()}
                </span>
                <span className="text-2xl font-black text-red-900 uppercase tracking-[0.3em] italic">
                  USD
                </span>
              </div>
            </div>
            <div className="md:text-right max-w-sm border-r border-red-900/40 pr-8 py-2">
              <p className="text-[11px] text-gray-500 uppercase leading-relaxed font-black tracking-[0.2em] italic">
                {lang === "es"
                  ? "Flujo de energía desviado por falta de expansión. Completa el Nivel 01 para detener la fuga."
                  : "Energy flow diverted due to lack of expansion. Complete Level 01 to stop the leakage."}
              </p>
            </div>
          </div>

          <div className="mt-12 h-2 w-full bg-white/5 rounded-full overflow-hidden p-[2px]">
            <div
              className="h-full bg-red-600 rounded-full transition-all duration-[2000ms] ease-out shadow-[0_0_20px_rgba(220,38,38,0.5)]"
              style={{ width: `${(membersCount / goal) * 100}%` }}
            />
          </div>
        </section>

        {/* --- GRID DE ESTADÍSTICAS --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <StatCard
            title={lang === "es" ? "Balance Disponible" : "Available Balance"}
            value={`$${balance?.available_balance || 0}`}
            detail={
              lang === "es" ? "Liquidez inmediata" : "Immediate liquidity"
            }
            color="emerald"
          />
          <StatCard
            title={lang === "es" ? "Total Ganado" : "Total Earned"}
            value={`$${balance?.total_earned || 0}`}
            detail={
              lang === "es" ? "Acumulado histórico" : "Historical accumulated"
            }
            color="blue"
          />
          <StatCard
            title={lang === "es" ? "Nodos Activos" : "Active Nodes"}
            value={membersCount}
            detail={
              lang === "es"
                ? `${goal - membersCount} para el siguiente hito`
                : `${goal - membersCount} for next milestone`
            }
            color="blue"
          />
        </div>

        {/* --- SECCIÓN DE ACCIÓN (ESTILO TERMINAL) --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {/* FUNDAR UMBRAL */}
          {/* --- NODO DE ENTROPÍA (REEMPLAZO AGRESIVO) --- */}
          <div className="p-10 bg-[#0a0a0a] border border-red-900/20 rounded-[40px] flex items-center justify-between shadow-2xl relative overflow-hidden group cursor-default">
            {/* EFECTO DE FONDO: RUIDO TÉCNICO */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.02] pointer-events-none" />

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <span className="h-1.5 w-1.5 bg-red-600 rounded-full animate-pulse shadow-[0_0_10px_rgba(220,38,38,0.5)]" />
                <h4 className="text-[9px] font-black uppercase tracking-[0.5em] text-red-600 italic">
                  {lang === "es" ? "Integridad" : "Integrity"}: 94%
                </h4>
              </div>
              <h4 className="text-xl font-black uppercase italic tracking-tighter text-gray-400 group-hover:text-white transition-colors">
                {lang === "es" ? "Decaimiento de Red" : "Network Decay"}
              </h4>
              <p className="text-[8px] text-gray-700 uppercase font-black tracking-widest mt-2 italic">
                {lang === "es"
                  ? "Sincronía perdiendo fuerza por inactividad"
                  : "Synchrony losing strength due to inactivity"}
              </p>
            </div>

            <div className="relative z-10 text-right">
              <span className="text-3xl grayscale opacity-20 group-hover:opacity-100 group-hover:grayscale-0 transition-all duration-1000">
                💀
              </span>
            </div>
          </div>

          {/* PROTOCOLO DE BÓVEDA */}
          <Link
            href="/admin/benefits"
            className="p-12 bg-[#0a0a0a] border border-white/5 rounded-[50px] flex items-center justify-between group hover:border-emerald-600 hover:bg-[#0c0c0c] transition-all duration-500 shadow-2xl relative overflow-hidden"
          >
            <div className="relative z-10">
              <h4 className="text-2xl font-black uppercase italic tracking-tighter group-hover:text-emerald-500 transition-colors">
                {lang === "es" ? "Protocolo de Bóveda" : "Vault Protocol"}
              </h4>
              <p className="text-[10px] text-gray-600 uppercase font-black tracking-[0.4em] mt-3 italic">
                {lang === "es"
                  ? "GESTIONAR BENEFICIOS Y RETIROS"
                  : "MANAGE BENEFITS AND WITHDRAWALS"}
              </p>
            </div>
            <span className="text-4xl group-hover:translate-x-4 transition-transform duration-500 relative z-10">
              →
            </span>
            <div className="absolute inset-0 bg-emerald-600/0 group-hover:bg-emerald-600/5 transition-colors" />
          </Link>
        </div>
        {/* --- PROTOCOLO DE ACCESO ÉLITE: SECCIÓN X (GREEN GLITCH) --- */}
        <section className="mt-24 mb-12 animate-in fade-in slide-in-from-bottom-10 duration-1000">
          {/* VALIDACIÓN: Admin o Nivel Maestro (500⚡) */}
          {isAdmin || (stats?.totalLikes || 0) * 10 >= 500 ? (
            <div className="relative p-[1px] rounded-[40px] bg-green-500/20 shadow-[0_0_60px_rgba(34,197,94,0.15)]">
              <div className="bg-[#050505] rounded-[39px] p-12 text-center relative overflow-hidden border border-green-500/30">
                {/* Luz ambiental en corto (Verde) */}
                <div className="absolute -top-24 -right-24 w-64 h-64 bg-green-600/10 blur-[120px] animate-[pulse_2s_infinite]" />

                <h4 className="text-[10px] font-black text-green-500 uppercase tracking-[0.5em] mb-6 italic animate-[pulse_0.5s_infinite]">
                  {lang === "es"
                    ? "ALERTA: ACCESO ALPHA DETECTADO"
                    : "ALERT: ALPHA ACCESS DETECTED"}
                </h4>

                <h3 className="text-2xl font-black uppercase italic tracking-tighter text-white mb-10 max-w-md mx-auto leading-tight">
                  {lang === "es"
                    ? "HAS TRASCENDIDO EL FORO. EL ARSENAL TE ESPERA."
                    : "YOU HAVE TRANSCENDED THE FORUM. THE ARSENAL AWAITS."}
                </h3>

                <Link href="/seccionX">
                  <button className="group relative px-14 py-6 bg-green-600 text-white rounded-2xl font-black text-[12px] uppercase tracking-[0.4em] transition-all duration-300 shadow-[0_0_40px_rgba(34,197,94,0.5)] active:scale-95 overflow-hidden border border-green-400/50">
                    {/* EFECTO GLITCH DE FONDO */}
                    <div className="absolute inset-0 bg-white/10 -translate-x-full group-hover:animate-[shiver_0.3s_infinite] opacity-0 group-hover:opacity-100 transition-opacity" />

                    <span className="relative z-10 flex items-center justify-center gap-4">
                      <span className="animate-[bounce_0.2s_infinite] text-xl">
                        ⚡
                      </span>
                      <span className="relative">
                        {/* Texto con sombra en corto */}
                        <span className="absolute top-0 left-0 -ml-[2px] text-red-500 opacity-80 animate-[ping_0.1s_infinite] mix-blend-screen">
                          {lang === "es"
                            ? "EJECUTAR SECCIÓN X_"
                            : "EXECUTE SECTION X_"}
                        </span>
                        {lang === "es"
                          ? "EJECUTAR SECCIÓN X_"
                          : "EXECUTE SECTION X_"}
                      </span>
                    </span>
                  </button>
                </Link>

                <p className="mt-8 text-[7px] text-green-500/50 font-mono uppercase tracking-[0.3em] italic">
                  {">"} UMBRAL_OS: SECURE_CHANNEL_ESTABLISHED //
                  MASTER_RANK_VERIFIED
                </p>
              </div>
            </div>
          ) : (
            /* ESTADO BLOQUEADO: El muro de cristal */
            <div className="bg-white/[0.02] border border-white/5 rounded-[40px] p-16 text-center opacity-30 grayscale group hover:opacity-50 transition-all">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-8 border border-white/10 group-hover:border-red-500/30">
                <span className="text-2xl">🔒</span>
              </div>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.5em] mb-3">
                {lang === "es" ? "SECCIÓN X BLOQUEADA" : "SECTION X LOCKED"}
              </p>
              <p className="text-[8px] text-gray-700 font-bold uppercase tracking-[0.2em] max-w-xs mx-auto">
                {lang === "es"
                  ? "Sincroniza 500⚡ de energía para desbloquear la Auditoría de Obsolescencia Mundial"
                  : "Synchronize 500⚡ of energy to unlock the Global Obsolescence Audit"}
              </p>
            </div>
          )}
        </section>

        {/* ESTILO PARA EL GLITCH (Añádelo en tu globals.css o dentro de un tag <style>) */}
        <style jsx>{`
          @keyframes shiver {
            0% {
              transform: translateX(-10%) skewX(-15deg);
            }
            50% {
              transform: translateX(10%) skewX(15deg);
            }
            100% {
              transform: translateX(-10%) skewX(-15deg);
            }
          }
        `}</style>
        {/* --- FOOTER TÉCNICO --- */}
        <footer className="pt-20 text-center space-y-4 opacity-30">
          <p className="text-[9px] text-gray-500 font-black uppercase tracking-[1em] italic">
            Umbral Global Command Center | Soberanía de Datos Activa
          </p>
          <p className="text-[8px] text-gray-700 font-mono uppercase tracking-widest">
            Operated by JUAN SEBASTIAN CAMPOS MALAVER | Node: {user?.id}
          </p>
        </footer>
      </div>
    </main>
  );
}
