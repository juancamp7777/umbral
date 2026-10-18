"use client";
import React from "react";
import Link from "next/link";

export default function ArsenalModule({
  lang,
  community,
  posts,
  resources,
  HiveMindOracle,
  TacticalArbitrage,
  isDeepWorkActive,
  setIsDeepWorkActive,
  dwTime,
  syncWorkTime,
  capital,
  setCapital,
  growth,
  years,
  userHistory, // ⚡ RECIBE EL CABLE
  userEnergy, // ⚡ RECIBE EL CABLE
  selectedProtocol,
  setSelectedProtocol,
  protocolInput,
  setProtocolInput,
  handleUnlockRoadmap,
  roadmapResult,
  displayedText,
  isGenerating,
}: any) {
  return (
    <section className="animate-in fade-in duration-700 space-y-12 pb-20">
      <header className="text-center mb-16">
        <h3 className="text-[12px] font-black uppercase tracking-[0.9em] text-blue-500 mb-2 italic">
          {lang === "es" ? "Arsenal de Operaciones" : "Operations Arsenal"}
        </h3>
        <p className="text-gray-600 text-[9px] font-bold uppercase tracking-widest italic">
          {lang === "es"
            ? "Herramientas de Ejecución para Nodos de Élite"
            : "Execution Tools for Elite Nodes"}
        </p>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Busca esta sección en ArsenalModule.tsx y reemplázala */}
        <HiveMindOracle
          lang={lang}
          posts={posts}
          userHistory={userHistory}
          userEnergy={userEnergy}
        />
        {/* ⚡ CARD DE ACCESO AL MARKETPLACE P2P */}
        <div className="md:col-span-2 bg-[#050505] border border-blue-500/30 p-8 rounded-[40px] relative overflow-hidden group hover:border-blue-500 transition-all duration-500 shadow-[0_0_30px_rgba(168,85,247,0.1)]">
          {/* Efecto de radar de fondo */}
          <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-blue-600/10 blur-[80px] group-hover:bg-blue-600/20 transition-all" />

          <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
            <div className="text-center md:text-left">
              <h4 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.4em] mb-2 italic">
                Liquidity Protocol v2.0
              </h4>
              <h3 className="text-2xl font-black text-white italic uppercase tracking-tighter">
                {lang === "es"
                  ? "Terminal de Arbitraje P2P"
                  : "P2P Arbitrage Terminal"}
              </h3>
              <p className="text-gray-500 text-[10px] uppercase font-bold tracking-widest mt-2 max-w-md">
                {lang === "es"
                  ? "Compra y vende energía (⚡) directamente con otros nodos. Liquidez inmediata bajo protocolo de búnker."
                  : "Buy and sell energy (⚡) directly with other nodes. Immediate liquidity under bunker protocol."}
              </p>
            </div>

            <Link href="/market">
              <button className="px-12 py-5 bg-white text-black font-[1000] text-[10px] uppercase tracking-[0.3em] italic rounded-2xl hover:bg-blue-600 hover:text-white transition-all shadow-[0_10px_40px_rgba(0,0,0,0.5)] active:scale-95">
                {lang === "es" ? "ENTRAR_A_LA_RED" : "ENTER_NETWORK"}
              </button>
            </Link>
          </div>
        </div>

        {/* ⚡ ESTA ES LA LÍNEA QUE DEBES PEGAR ⚡ */}
        <TacticalArbitrage
          lang={lang}
          resources={resources}
          community={community}
        />
        {/* --- HERRAMIENTA 1: DEEP WORK TRACKER --- */}
        <div
          className={`p-10 rounded-[40px] border transition-all duration-1000 ${isDeepWorkActive ? "bg-blue-600/20 border-blue-500 shadow-[0_0_50px_rgba(168,85,247,0.2)]" : "bg-[#080808] border-white/5"}`}
        >
          <div className="flex justify-between items-start mb-8">
            <div>
              <h4 className="text-xl font-black italic uppercase tracking-tighter text-white">
                {lang === "es" ? "Modo Enfoque" : "Focus Mode"}
              </h4>
              <p className="text-[8px] font-black text-blue-500 uppercase tracking-widest mt-1">
                {lang === "es"
                  ? "Frecuencia de Trabajo Puro"
                  : "Pure Work Frequency"}
              </p>
            </div>
            <span className="text-2xl animate-pulse">
              {isDeepWorkActive ? "🌀" : "⏱️"}
            </span>
          </div>

          <div className="text-center py-10">
            <div className="text-6xl font-black italic tabular-nums text-white mb-4">
              {new Date(dwTime * 1000).toISOString().substr(11, 8)}
            </div>
            <p className="text-[7px] text-gray-500 uppercase font-black tracking-[0.3em]">
              {lang === "es"
                ? "Tiempo de Vida Invertido"
                : "Invested Life Time"}
            </p>
          </div>

          <button
            onClick={() => {
              // ⚡ PASO TÁCTICO: Si el protocolo está activo, guardamos los segundos antes de apagar
              if (isDeepWorkActive) {
                syncWorkTime();
              }
              setIsDeepWorkActive(!isDeepWorkActive);
            }}
            className={`w-full py-5 rounded-2xl font-black text-[10px] uppercase tracking-[0.4em] transition-all ${
              isDeepWorkActive
                ? "bg-red-600 text-white shadow-lg"
                : "bg-white text-black hover:bg-blue-600 hover:text-white"
            }`}
          >
            {isDeepWorkActive
              ? lang === "es"
                ? "DETENER PROTOCOLO"
                : "STOP PROTOCOL"
              : lang === "es"
                ? "INICIAR ENFOQUE"
                : "START FOCUS"}
          </button>
        </div>

        {/* --- HERRAMIENTA 2: WEALTH FORGE --- */}
        <div className="bg-[#080808] border border-white/5 p-10 rounded-[40px] shadow-2xl relative overflow-hidden group transition-all hover:border-amber-500/30">
          <div className="flex justify-between items-start mb-8 relative z-10">
            <div>
              <h4 className="text-xl font-black italic uppercase tracking-tighter text-white">
                Wealth Forge
              </h4>
              <p className="text-[8px] font-black text-amber-500 uppercase tracking-widest mt-1">
                {lang === "es"
                  ? "Proyección de Soberanía"
                  : "Sovereignty Projection"}
              </p>
            </div>
            <span className="text-2xl">⚛️</span>
          </div>

          <div className="relative flex items-center justify-center py-6 z-10">
            <div
              className="rounded-full bg-gradient-to-tr from-amber-600 to-yellow-300 transition-all duration-700 ease-out shadow-[0_0_60px_rgba(245,158,11,0.3)]"
              style={{
                width: `${Math.min(80 + growth * 1.5, 150)}px`,
                height: `${Math.min(80 + growth * 1.5, 150)}px`,
                transform: `scale(${1 + capital / 100000})`,
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="text-black font-black italic text-[11px]">
                $
                {Math.floor(
                  capital * Math.pow(1 + growth / 100, 5),
                ).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="space-y-4 mt-6 relative z-10">
            <input
              type="range"
              min="100"
              max="100000"
              step="100"
              value={lang === "es" ? capital : `USD ${capital}`}
              onChange={(e) => setCapital(Number(e.target.value))}
              className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <div className="flex justify-between text-[8px] font-black text-gray-500 uppercase tracking-widest">
              <span>Capital: ${capital}</span>
              <span>{lang === "es" ? "5 Años" : "5 Years"}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-[#080808] border border-white/5 p-10 rounded-[40px] shadow-2xl relative overflow-hidden transition-all hover:border-purple-500/30">
        <div className="flex justify-between items-start mb-10 relative z-10">
          <div>
            <h4 className="text-xl font-black italic uppercase tracking-tighter text-white">
              {lang === "es" ? "Bóveda de Protocolos" : "Protocol Vault"}
            </h4>
            <p className="text-[8px] font-black text-purple-500 uppercase tracking-widest mt-1">
              {lang === "es"
                ? "Ingeniería Inversa de Ataque"
                : "Attack Reverse Engineering"}
            </p>
          </div>
          <span className="text-2xl">📜</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 relative z-10">
          {[
            {
              id: "ventas",
              label: lang === "es" ? "Estructura de Ventas" : "Sales Structure",
              icon: "💰",
            },
            {
              id: "contenido",
              label: lang === "es" ? "Matriz de Viralidad" : "Virality Matrix",
              icon: "📱",
            },
            {
              id: "mindset",
              label:
                lang === "es" ? "Recalibración Mental" : "Mental Recalibration",
              icon: "🧠",
            },
          ].map((p: any) => (
            <button
              key={p.id}
              onClick={() => setSelectedProtocol(p.id)}
              className={`p-5 rounded-2xl border text-[9px] font-black uppercase tracking-widest transition-all duration-300 ${
                selectedProtocol === p.id
                  ? "bg-purple-600 border-purple-400 text-white shadow-[0_0_20px_rgba(168,85,247,0.3)] scale-[1.02]"
                  : "bg-white/5 border-white/5 text-gray-500 hover:text-white hover:bg-white/10"
              }`}
            >
              <div className="text-xl mb-2">{p.icon}</div>
              {p.label}
            </button>
          ))}
        </div>

        {selectedProtocol && (
          <div className="animate-in slide-in-from-top-4 duration-500 relative z-10">
            <div className="bg-purple-500/5 border border-purple-500/20 rounded-3xl p-8">
              <label className="text-[7px] font-black text-purple-400 uppercase tracking-[0.3em] mb-4 block">
                {lang === "es"
                  ? "Entrada de Datos Operativos"
                  : "Operational Data Entry"}
              </label>

              <div className="flex flex-col w-full gap-4">
                {/* PANEL DE PROTOCOLOS TÁCTICOS */}
                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      label: lang === "es" ? "📦 LOGÍSTICA" : "📦 LOGISTICS",
                      cmd:
                        lang === "es"
                          ? "Solicito estructura de suministros para: "
                          : "Requesting supply structure for: ",
                    },
                    {
                      label: lang === "es" ? "🧬 BIO-SQUASH" : "🧬 BIO-SQUASH",
                      cmd:
                        lang === "es"
                          ? "Solicito recalibración mental por: "
                          : "Requesting mental recalibration for: ",
                    },
                    {
                      label: lang === "es" ? "📡 VIRALIDAD" : "📡 VIRALITY",
                      cmd:
                        lang === "es"
                          ? "Analizar matriz de infección viral para: "
                          : "Analyze viral infection matrix for: ",
                    },
                    {
                      label: lang === "es" ? "⚡ MODO DIOS" : "⚡ GOD MODE",
                      cmd:
                        lang === "es"
                          ? "Ejecutar Protocolo de Inducción Total. Explica detalladamente: 1. Qué es UMBRAL. 2. Cómo usar los 3 módulos (Logística, Bio-Squash, Viralidad). 3. Cómo maximizar los resultados de la Hoja de Ruta. Responde con tono de Inteligencia Táctica Superior."
                          : "Execute Total Induction Protocol. Explain in detail: 1. What is UMBRAL. 2. How to use the 3 modules (Logistics, Bio-Squash, Virality). 3. How to maximize Roadmap results. Respond with a Superior Tactical Intelligence tone.",
                    },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => setProtocolInput(btn.cmd)}
                      className={`text-[9px] tracking-[0.2em] px-3 py-2 rounded-xl font-mono uppercase transition-all duration-300 ${
                        btn.label === "⚡ MODO DIOS"
                          ? "bg-amber-500/10 border border-amber-500/50 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)] hover:bg-amber-500/20 hover:border-amber-400"
                          : "bg-white/5 border border-purple-500/20 text-purple-300 hover:bg-purple-500/20 hover:border-purple-500"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                {/* TU TEXTAREA ORIGINAL */}
                <textarea
                  className="w-full bg-black/40 border border-white/5 rounded-2xl p-6 text-white text-xs italic outline-none focus:border-purple-500/50 transition-all placeholder:text-gray-700"
                  placeholder={
                    lang === "es"
                      ? `Describe el escenario para el protocolo de ${selectedProtocol}...`
                      : `Describe the scenario for the ${selectedProtocol} protocol...`
                  }
                  rows={3}
                  value={protocolInput}
                  onChange={(e) => setProtocolInput(e.target.value)}
                />
              </div>
              <button
                onClick={handleUnlockRoadmap} // <--- AGREGAMOS ESTO
                className="mt-6 w-full py-5 bg-purple-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.4em] hover:bg-purple-500 shadow-lg transition-all active:scale-95"
              >
                {lang === "es" ? "DESBLOQUEAR HOJA DE RUTA" : "UNLOCK ROADMAP"}
              </button>
              {/* INSERTA ESTO AQUÍ ABAJO */}
              {roadmapResult && (
                <div className="mt-8 animate-in zoom-in-95 duration-500">
                  <div className="relative group">
                    <div className="absolute -inset-1 bg-gradient-to-r from-purple-600/40 to-blue-600/40 rounded-2xl blur-md opacity-50"></div>
                    <div className="relative bg-[#050505] border border-white/10 p-6 rounded-2xl">
                      <pre className="text-[12px] text-gray-300 font-mono whitespace-pre-wrap italic leading-relaxed">
                        <span className="text-purple-500 mr-2">{">>>"}</span>

                        {/* CAMBIAMOS ESTO: Ahora mostramos el texto que se escribe poco a poco */}
                        {displayedText}

                        {/* El cursor parpadea si está generando O si todavía está escribiendo el texto */}
                        {(isGenerating || displayedText !== roadmapResult) && (
                          <span className="inline-block w-2 h-4 bg-purple-500 animate-pulse ml-2 shadow-[0_0_10px_#a855f7]" />
                        )}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Fondo de seguridad */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/5 blur-[100px] -z-0 pointer-events-none"></div>
      </div>
    </section>
  );
}
