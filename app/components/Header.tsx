"use client";
import { tL } from "@/lib/languages";
import { MASTER_TENANT_ID } from "@/lib/tenant-constants";
import { useState, useEffect } from "react"; // <--- AGREGAMOS useEffect AQUÍ
import { supabase } from "../lib/supabaseClient"; // <--- AGREGAMOS ESTE IMPORT (Verifica que la ruta a tu lib sea correcta)
import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { useLang, LANGS } from "../context/LanguageContext";
import { useTenant } from "../context/TenantContext";
import { createPortal } from "react-dom";
export default function Header() {
  const { user, isAdmin, isCreator, logout, role } = useAuth();
  const [showRules, setShowRules] = useState(false);
  const { lang, setLang, t } = useLang();
  const tenant = useTenant(); // 🏷️ WHITE-LABEL: marca del tenant (maestro = "Umbral")
  // En el dominio de una marca blanca no se muestran las cosas propias de Umbral (vender marca blanca, Dev Hub, manifiesto…)
  const isMasterBrand = !tenant || tenant.id === MASTER_TENANT_ID;
  // --- INYECCIÓN DE SINCRONÍA ---
  const [pulseStatus, setPulseStatus] = useState<
    "alpha" | "drift" | "critical"
  >("alpha");

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`brand_pulse_${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "system_logs",
          // 🛑 Eliminamos el filtro complejo de Supabase que está fallando
        },
        (payload: any) => {
          // 🕵️ Filtramos manualmente en el cliente para asegurar precisión
          const targetId = payload.new.payload?.user_id;

          if (targetId === user.id) {
            console.log(
              "🔥 EVENTO CAPTURADO PARA ESTE NODO:",
              payload.new.event_type,
            );
            const type = payload.new.event_type;

            if (type === "EXECUTION_DRIFT") {
              setPulseStatus("drift");
              setTimeout(() => setPulseStatus("alpha"), 100000);
            } else if (type === "NODE_LOCKDOWN") {
              setPulseStatus("critical");
            }
          }
        },
      )
      .subscribe((status: string) => {
        console.log(`🛰️ Usuario [${user.id.slice(0, 5)}] Estado:`, status);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);
  const pulseStyles = {
    alpha:
      "bg-blue-600 border-transparent shadow-[0_0_15px_rgba(147,51,234,0.4)]",
    drift:
      "bg-yellow-500 border-yellow-300 border-2 animate-pulse shadow-[0_0_30px_rgba(234,179,8,1)] scale-110",
    critical:
      "bg-red-600 border-red-400 border-4 animate-bounce shadow-[0_0_40px_rgba(220,38,38,1)] scale-125",
  };

  const changeLang = (newLang: "es" | "en") => {
    setLang(newLang);
  };

  return (
    <>
      

      {/* 2. EL HEADER (CON EL AJUSTE DE POSICIÓN TOP-7 PARA EL TICKER) */}
      <header className="sticky top-0 z-[1000] w-full border-b border-white/5 bg-[#050505]/90 backdrop-blur-xl">
        
        {/* 🚀 NÚCLEO TÁCTIL: Propiedades nativas de scroll horizontal sin barras feas */}
        <div className="w-full flex h-16 items-center px-6 md:px-10 overflow-x-auto overflow-y-hidden touch-pan-x overscroll-x-contain [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
          
          {/* LADO IZQUIERDO Y CENTRO (shrink-0 es vital para que nada se aplaste) */}
          <div className="flex items-center gap-8 shrink-0">
            <Link href="/" className="flex items-center gap-2 group shrink-0" aria-label={tenant?.name || "Umbral"}>
              {tenant?.logo_url ? (
                // Logo de la marca: se respeta su forma (cuadrado o alargado), sin recortarlo
                <img src={tenant.logo_url} alt={tenant?.name || "Umbral"} className="h-8 w-auto max-w-[160px] object-contain" />
              ) : (
                <div
                  className={`h-8 w-8 rounded-lg flex items-center justify-center transition-all duration-500 group-hover:rotate-12 border-2 overflow-hidden ${pulseStyles[pulseStatus]}`}
                >
                  <span className="text-white font-black text-sm">{(tenant?.name || "U").charAt(0).toUpperCase()}</span>
                </div>
              )}

              {(!tenant?.logo_url || tenant?.show_name !== false) && (
                <span className="text-xl font-bold tracking-tighter bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                  {tenant?.name || "Umbral"}
                </span>
              )}
            </Link>

            {/* 🛡️ CIRUGÍA AQUÍ: Quitamos 'hidden' y usamos flex. Todo el nav ahora fluye */}
            <nav className="flex items-center gap-6 shrink-0">
              <Link
                href="/explore"
                className="text-sm font-medium text-gray-400 hover:text-white transition-colors shrink-0"
              >
                {t.navExplore}
              </Link>

              {/* 👑 WHITE-LABEL — "tu propia plataforma" (botón estrella, muy llamativo) */}
              {isMasterBrand && (
              <Link
                href="/white-label"
                className="relative flex items-center gap-2 px-4 py-1.5 rounded-full font-black uppercase tracking-[0.2em] text-[10px] text-black bg-gradient-to-r from-blue-500 to-emerald-400 shadow-[0_0_22px_rgba(147,51,234,0.55)] hover:shadow-[0_0_34px_rgba(16,185,129,0.7)] hover:scale-105 active:scale-95 transition-all shrink-0"
              >
                <span className="absolute -top-1.5 -right-1.5 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border border-black/40"></span>
                </span>
                <span className="text-sm leading-none">👑</span>
                {t.navYourOwn}
              </Link>
              )}

              {/* BOTÓN INTELIGENTE: CENTRO DE MANDO */}
              <Link
                href="/dashboard"
                className="flex items-center gap-2 px-3 py-1 bg-blue-600/10 border border-blue-500/30 rounded-full hover:bg-blue-600/20 transition-all group shrink-0"
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500"></span>
                </span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400 group-hover:text-white transition-colors">
                  {!user
                    ? tL(lang, "Fundar", "Found")
                    : isAdmin || role === "creator"
                      ? tL(lang, "Mi panel", "My dashboard")
                      : tL(lang, "Mi nivel", "My level")}
                </span>
              </Link>

              {user && (
                <Link
                  href="/purchases"
                  className="text-[10px] font-black text-gray-500 hover:text-blue-400 uppercase tracking-widest transition-colors shrink-0"
                >
                  {tL(lang, "Mis compras", "My purchases")}
                </Link>
              )}

              <Link
                href="/support"
                className="text-[10px] font-black text-gray-500 hover:text-blue-400 uppercase tracking-widest transition-colors shrink-0"
              >
                {t.navSupport}
              </Link>

              {isMasterBrand && (
              <Link
                href="/dev-hub"
                className="flex items-center gap-2 group px-3 py-1 rounded-full border border-emerald-500/10 hover:border-emerald-500/30 transition-all shrink-0"
              >
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500/80 group-hover:text-emerald-400 transition-colors">
                  Dev Hub
                </span>
              </Link>
              )}

              {/* 🎯 MARKETPREDATOR (herramienta de lujo) */}
              {isMasterBrand && (
              <Link
                href="/predator"
                className="flex items-center gap-2 group px-3 py-1 rounded-full border border-blue-500/30 bg-blue-600/10 hover:bg-blue-600 transition-all shrink-0"
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500"></span>
                </span>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400 group-hover:text-white transition-colors">
                  MarketPredator
                </span>
              </Link>
              )}

              {isMasterBrand && (
              <Link
                href="/superiority"
                className="flex items-center gap-2 px-3 py-1 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/40 transition-all group shrink-0"
              >
                <span className="text-red-500 animate-pulse group-hover:scale-110 transition-transform">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                </span>
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-red-500/90">
                  {t.navManifesto}
                </span>
              </Link>
              )}

              {/* Beneficios: recompensas para creadores de Umbral (información pública) */}
              {isMasterBrand && (
              <Link
                href="/admin/benefits"
                className="px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[9px] font-[1000] uppercase tracking-[0.3em] hover:bg-emerald-50 hover:text-white transition-all shadow-[0_0_15px_rgba(16,185,129,0.2)] shrink-0"
              >
                {t.navBenefits}
              </Link>
              )}

              <button
                onClick={() => setShowRules(true)}
                className="flex items-center gap-2 group px-3 py-1 rounded-full border border-blue-500/10 hover:border-blue-500/30 transition-all shrink-0"
              >
                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(168,85,247,0.8)]" />
                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500/80 group-hover:text-blue-400 transition-colors">
                  {tL(lang, "Reglas", "Rules")}
                </span>
              </button>

              {user && (
                <Link
                  href="/my-projects"
                  className="text-sm font-medium text-gray-400 hover:text-white transition-colors mr-2 shrink-0"
                >
                  {t.navProjects}
                </Link>
              )}
            </nav>
          </div>

          {/* LADO DERECHO: Perfil e Idioma. */}
          <div className="flex items-center gap-2 ml-8 md:ml-auto shrink-0 flex-nowrap min-w-max pr-6">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as any)}
              aria-label="Language / Idioma"
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-[10px] font-black text-gray-300 outline-none cursor-pointer mr-4 hover:text-white focus:border-blue-500/50 transition-colors"
            >
              {LANGS.map((l) => (
                <option key={l.code} value={l.code} className="bg-[#0a0a0a] text-white">
                  {l.flag} {l.label}
                </option>
              ))}
            </select>
            
            {user ? (
              <>
                {/* Fundar es gratis para cualquier usuario con sesión */}
                <Link
                  href="/creator/new-community"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black px-4 py-2 rounded-full transition-all shadow-lg uppercase tracking-widest whitespace-nowrap shrink-0"
                >
                  {isAdmin ? tL(lang, "Crear", "Create") : tL(lang, "Fundar", "Found")}
                </Link>

                {(isAdmin || isCreator) && (
                  <Link
                    href="/crm"
                    className="text-[10px] font-black text-gray-300 hover:text-white uppercase tracking-widest transition-colors shrink-0"
                  >
                    📇 CRM
                  </Link>
                )}

                {(isAdmin || isCreator) && (
                  <Link
                    href="/inbox"
                    className="text-[10px] font-black text-gray-300 hover:text-white uppercase tracking-widest transition-colors shrink-0"
                  >
                    💬 {tL(lang, "Mensajes", "Messages")}
                  </Link>
                )}

                {isAdmin && (
                  <Link
                    href="/admin/communities"
                    className="bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 text-[10px] uppercase tracking-widest font-bold px-4 py-2 rounded-full border border-blue-600/30 transition-all shrink-0"
                  >
                    {t.navAdmin || "CONTROL"}
                  </Link>
                )}

                <div className="h-8 w-px bg-white/10 mx-2" />
                <button
                  onClick={() => logout()}
                  className="text-[10px] font-black text-gray-500 hover:text-blue-400 uppercase tracking-widest transition-colors shrink-0"
                >
                  {tL(lang, "SALIR", "EXIT")}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-sm font-black text-gray-400 hover:text-white uppercase tracking-widest transition-colors shrink-0"
                >
                  {t.navLogin}
                </Link>
                <Link
                  href="/register"
                  className="bg-white text-black text-[10px] font-black px-5 py-2 rounded-full hover:bg-blue-50 transition-all active:scale-95 uppercase tracking-widest shrink-0"
                >
                  {t.navRegister}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      {/* 📜 MODAL DE REGLAS: ELEVACIÓN A NIVEL DE SOBERANÍA */}
      {/* 📜 MODAL DE REGLAS: TELETRANSPORTADO FUERA DEL SENSOR */}
      {showRules &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[10000] flex items-center justify-center p-6 backdrop-blur-2xl bg-black/90 animate-in fade-in duration-500">
            <div className="relative max-w-2xl w-full bg-[#0a0a0a] border border-white/10 rounded-[40px] p-10 md:p-16 shadow-[0_0_100px_rgba(0,0,0,1)] overflow-hidden animate-in zoom-in duration-300">
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/5 blur-[100px] -z-10 pointer-events-none" />

              <button
                onClick={() => setShowRules(false)}
                className="absolute top-8 right-8 text-gray-500 hover:text-white transition-all font-black text-[10px] uppercase tracking-[0.3em] z-50"
              >
                [ {tL(lang, "Cerrar", "Close")} ]
              </button>

              <h2 className="text-4xl font-black uppercase italic tracking-tighter mb-8 bg-gradient-to-r from-blue-500 to-white bg-clip-text text-transparent">
                {tL(lang, "Protocolo Umbral", "Threshold Protocol")}
              </h2>

              <div className="space-y-8 text-left">
                <section className="space-y-2">
                  <h3 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em]">
                    01. {tL(lang, "La Ley del Cinco", "The Law of Five")}
                  </h3>
                  <p className="text-xs text-gray-400 leading-relaxed font-medium uppercase tracking-wider">
                    {tL(lang, "Tienes derecho a manifestar hasta 5 Nodos de Realidad. La expansión al 6º portal requiere un Canon de $10 USD.", "You have the right to manifest up to 5 Reality Nodes. Expansion to the 6th portal requires a $10 USD Canon.")}
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em]">
                    02.{" "}
                    {tL(lang, "El Tributo de Sincronía", "The Synchrony Tribute")}
                  </h3>
                  <p className="text-xs text-gray-400 leading-relaxed font-medium uppercase tracking-wider">
                    {tL(lang, "El creador recibe el 95% de cada carga de energía. La red retiene el 5% como tributo.", "The creator receives 95% of each energy charge. The network retains 5% as tribute.")}
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em]">
                    03. {tL(lang, "Vínculo de Red", "Network Bond")}
                  </h3>
                  <p className="text-xs text-gray-400 leading-relaxed font-medium uppercase tracking-wider">
                    {tL(lang, "Los Iniciados tributan al Creador; los Creadores tributan a la Matriz.", "Initiates tribute to the Creator; Creators tribute to the Matrix.")}
                  </p>
                </section>

                <section className="space-y-2">
                  <h3 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em]">
                    04.{" "}
                    {tL(lang, "Protocolo de Gracia", "Grace Protocol")}
                  </h3>
                  <p className="text-xs text-gray-400 leading-relaxed font-medium uppercase tracking-wider">
                    {tL(lang, "Ante un fallo de energía, la Red otorga 7 rotaciones (días) de Gracia.", "In case of energy failure, the Network grants 7 rotations (days) of Grace.")}
                  </p>
                </section>
              </div>

              <button
                onClick={() => setShowRules(false)}
                className="mt-12 w-full py-5 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.4em] hover:bg-white hover:text-black transition-all"
              >
                {tL(lang, "He Entendido el Código", "I have understood the Code")}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
