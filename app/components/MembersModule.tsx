"use client";
import React from "react";

export default function MembersModule({
  posts,
  likes,
  lang,
  getRankInfo,
  community,
}: any) {
  // Extraemos los autores únicos basados en las transmisiones (posts)
  const uniqueAuthors = Array.from(new Set(posts.map((p: any) => p.author)));

  return (
    <section className="animate-in fade-in zoom-in duration-1000 space-y-16">
      {/* INYECCIÓN DE ESTILOS CSS PARA LA VIBRACIÓN ELÉCTRICA */}
      <style>{`
      @keyframes electric-shiver {
        0% { transform: translate(0, 0) scale(1.03); }
        20% { transform: translate(-1px, 1px) scale(1.031); }
        40% { transform: translate(-1px, -1px) scale(1.03); }
        60% { transform: translate(1px, 1px) scale(1.031); }
        80% { transform: translate(1px, -1px) scale(1.03); }
        100% { transform: translate(0, 0) scale(1.03); }
      }
      @keyframes pulse {
  0%, 100% { opacity: 0.4; transform: scale(1); }
  50% { opacity: 0.8; transform: scale(1.05); }
}
      .electric-node:hover {
        animation: electric-shiver 0.08s infinite;
        border-color: #a855f7 !important;
        box-shadow: 0 0 40px rgba(168, 85, 247, 0.4), inset 0 0 20px rgba(168, 85, 247, 0.2);
      }
    `}</style>

      <header className="text-center mb-24 relative">
        <div className="absolute inset-x-0 -top-32 h-64 bg-blue-600/5 blur-[120px] rounded-full -z-10 animate-pulse"></div>
        <h3 className="relative z-10 text-[12px] font-black uppercase tracking-[0.9em] text-blue-500 mb-4 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)] italic">
          {lang === "es"
            ? "Sincronización de la Red"
            : "Network Synchronization"}
        </h3>
        <div className="flex items-center justify-center gap-6 text-gray-600 text-[10px] font-bold uppercase tracking-[0.3em] italic">
          <span className="w-12 h-[1px] bg-gradient-to-r from-transparent to-gray-800"></span>
          {lang === "es" ? "Nodos Detectados" : "Nodes Detected"}:
          {Array.from(new Set(posts.map((p: any) => p.author))).length}
          <span className="w-12 h-[1px] bg-gradient-to-l from-transparent to-gray-800"></span>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {Array.from(new Set(posts.map((p: any) => p.author))).map(
          (authorName: any) => {
            const authorPosts = posts.filter(
              (p: any) => p.author === authorName,
            );

            // 🛡️ SOLO CAMBIA ESTA LÍNEA ESPECÍFICA:
            const totalLikesForAuthor = authorPosts.reduce(
              (acc: number, post: any) => acc + (likes?.[post.id] || 0), // <-- El ?. es la clave
              0,
            );
            const authorEnergy = totalLikesForAuthor * 10;
            const currentRank = getRankInfo(authorEnergy);
            const isMaster = authorEnergy >= 500;
            const isStaff =
              authorName === "Admin" || authorName === community?.owner_name;

            // --- LÓGICA DE RANGO BILINGÜE ---
            const currentRankLabel = isStaff
              ? lang === "es"
                ? "◈ AUTORIDAD SUPREMA ◈"
                : "◈ SUPREME AUTHORITY ◈"
              : lang === "es"
                ? currentRank.title
                : authorEnergy >= 500
                  ? "THRESHOLD MASTER"
                  : authorEnergy >= 100
                    ? "GUARDIAN"
                    : "INITIATE";
            return (
              <div
                key={authorName}
                className={`group relative p-[2px] rounded-[50px] transition-all duration-300 border-2 electric-node ${
                  isMaster
                    ? "border-purple-500/50 bg-purple-600/20 shadow-[0_0_50px_rgba(168,85,247,0.2)] scale-[1.03]"
                    : "border-white/5 bg-white/5 hover:border-purple-500/50"
                }`}
              >
                <div className="bg-[#080808] p-10 rounded-[48px] h-full relative overflow-hidden flex flex-col items-center justify-between">
                  {/* CAPA DE INTERFERENCIA Y RAYOS */}
                  <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] pointer-events-none"></div>
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-20 transition-opacity duration-300 bg-[radial-gradient(circle_at_center,rgba(168,85,247,0.5),transparent_70%)]"></div>

                  {/* IDENTIDAD CENTRADA */}
                  <div className="flex flex-col items-center gap-8 relative z-10 w-full">
                    <div className="relative">
                      {/* Aura de trueno permanente al hover */}
                      <div className="absolute -inset-10 rounded-full blur-3xl opacity-0 group-hover:opacity-40 transition-opacity duration-500 bg-purple-600"></div>

                      <div
                        className={`relative w-28 h-28 rounded-[40px] flex items-center justify-center text-4xl font-black italic border-2 transition-all duration-700 group-hover:rotate-[10deg] ${
                          isMaster
                            ? "bg-purple-950/40 border-purple-400 text-purple-400 shadow-[0_0_30px_rgba(168,85,247,0.6)]"
                            : "bg-black border-white/10 text-white group-hover:border-purple-500 group-hover:text-purple-400"
                        }`}
                      >
                        {authorName[0].toUpperCase()}
                        <span className="absolute -top-2 -right-2 text-xl animate-pulse group-hover:text-purple-400">
                          ⚡
                        </span>
                      </div>

                      <div className="absolute -bottom-2 -right-4 bg-white text-black text-[10px] font-black px-3 py-1 rounded-xl rotate-12 shadow-2xl border-b-2 border-gray-300">
                        LVL {Math.floor(authorEnergy / 50) + 1}
                      </div>
                    </div>

                    {/* NOMBRE DENTRO DEL CUADRO */}
                    <div className="text-center">
                      <h4
                        className={`text-2xl font-black uppercase tracking-tighter italic transition-all duration-300 ${
                          isMaster
                            ? "text-purple-400 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]"
                            : "text-white group-hover:text-purple-400"
                        }`}
                      >
                        {authorName}
                      </h4>
                      <p
                        className={`text-[9px] font-black uppercase tracking-[0.5em] italic mt-2 ${currentRank.color} group-hover:text-purple-500`}
                      >
                        {isStaff
                          ? lang === "es"
                            ? "◈ AUTORIDAD SUPREMA ◈"
                            : "◈ SUPREME AUTHORITY ◈"
                          : currentRankLabel}
                      </p>
                    </div>
                  </div>

                  {/* BARRA DE PODER MEJORADA */}
                  <div className="w-full mt-12 relative">
                    <div className="flex justify-between text-[8px] font-black text-gray-600 uppercase mb-3 tracking-[0.2em] italic">
                      <span>
                        {lang === "es"
                          ? "Sincronía del Enlace"
                          : "Link Synchrony"}
                      </span>
                      <span className="text-white group-hover:text-purple-400">
                        {authorEnergy} ⚡
                      </span>
                    </div>
                    <div className="h-[4px] w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <div
                        className={`h-full transition-all duration-[2000ms] ease-in-out ${
                          isMaster
                            ? "bg-purple-500 shadow-[0_0_20px_#a855f7]"
                            : "bg-blue-600 group-hover:bg-purple-500 group-hover:shadow-[0_0_15px_#a855f7]"
                        }`}
                        style={{
                          width: `${Math.min(100, (authorEnergy / 500) * 100)}%`,
                        }}
                      ></div>
                    </div>
                  </div>

                  {/* FOOTER STATS */}
                  <div className="w-full mt-10 pt-8 border-t border-white/[0.03] flex justify-between items-end opacity-20 group-hover:opacity-100 transition-all duration-500">
                    <div className="flex gap-8">
                      <div className="flex flex-col">
                        <span className="text-[7px] font-black text-gray-600 uppercase tracking-widest">
                          {lang === "es" ? "Transmisiones" : "Transmissions"}
                        </span>
                        <span className="text-sm font-black italic text-white">
                          {authorPosts.length}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[7px] font-black text-gray-600 uppercase tracking-widest">
                          {lang === "es" ? "Frecuencia" : "Frequency"}
                        </span>
                        <span className="text-sm font-black italic text-blue-500 group-hover:text-purple-500">
                          {authorEnergy}
                        </span>
                      </div>
                    </div>
                    <button className="text-[9px] font-black text-blue-500 uppercase tracking-widest hover:text-white transition-all group/btn flex items-center gap-2">
                      {lang === "es" ? "ANALIZAR" : "ANALYZE"}{" "}
                      <span className="group-hover/btn:translate-x-1 transition-transform">
                        →
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          },
        )}
      </div>
    </section>
  );
}
