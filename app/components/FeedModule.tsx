"use client";
import React from "react";

export default function FeedModule({
  posts,
  likes,
  handleLike,
  isAdmin,
  user,
  community,
  lang,
  fontSize,
  setFontSize,
  newPost,
  setNewPost,
  posting,
  handleCreatePost,
  handleEditPost,
  handleDeletePost,
  handleReportSignal,
  isPriority,
  setIsPriority,
  hasBroadcaster,
  hasAccess,
  stats,
  filterCategory,
  setFilterCategory,
  hoveredCategory,
  setHoveredCategory,
  postCategory,
  setPostCategory,
  isDeepWorkActive,
  Comments,
}: any) {
  return (
    <div
      className={`transition-all duration-1000 ${
        isDeepWorkActive
          ? "blur-2xl pointer-events-none scale-[0.98] opacity-50"
          : ""
      }`}
    >
      <div className="flex flex-col lg:flex-row gap-8 items-start animate-in fade-in duration-700">
        <section className="flex-1 space-y-12 w-full">
          {(isAdmin || user?.id === community?.owner_id || hasAccess) && (
            <div
              className={`relative p-[2px] rounded-[48px] transition-all duration-1000 ${
                stats.totalLikes * 10 >= 500
                  ? "bg-gradient-to-r from-purple-600 via-blue-500 to-purple-600 animate-pulse shadow-[0_0_40px_rgba(168,85,247,0.2)]"
                  : stats.totalLikes * 10 >= 100
                    ? "bg-gradient-to-r from-blue-600 to-blue-900 shadow-[0_0_20px_rgba(168,85,247,0.1)]"
                    : "bg-white/10"
              }`}
            >
              <div className="bg-[#0a0a0a] p-10 rounded-[45px] group focus-within:border-blue-500/30 transition-all">
                <div className="flex items-center gap-3 mb-4">
                  <span
                    className={`text-[8px] font-black uppercase tracking-[0.5em] ${
                      stats.totalLikes * 10 >= 500
                        ? "text-purple-400"
                        : "text-blue-500"
                    }`}
                  >
                    {stats.totalLikes * 10 >= 500
                      ? lang === "es"
                        ? "✦ Consola de Maestro ✦"
                        : "✦ Master Console ✦"
                      : lang === "es"
                        ? "Transmisión de Nodo"
                        : "Node Transmission"}
                  </span>
                </div>

                <textarea
                  className="w-full bg-transparent text-white outline-none italic text-2xl font-medium placeholder:text-gray-800 resize-none"
                  placeholder={
                    stats.totalLikes * 10 >= 500
                      ? lang === "es"
                        ? "Dicta tu sabiduría al umbral..."
                        : "Dictate your wisdom to the threshold..."
                      : lang === "es"
                        ? "Iniciando transmisión..."
                        : "Initiating transmission..."
                  }
                  rows={3}
                  value={newPost}
                  onChange={(e) => setNewPost(e.target.value)}
                />
                <div
                  className={`mt-4 p-4 rounded-2xl border transition-all ${hasBroadcaster ? "border-blue-500/30 bg-blue-500/5" : "border-white/5 bg-white/[0.02] opacity-50"}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span>{hasBroadcaster ? "📡" : "🔒"}</span>
                      <p className="text-[10px] font-black uppercase tracking-widest text-white">
                        {lang === "es"
                          ? "Transmisión de Alta Frecuencia"
                          : "High Frequency Broadcast"}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      disabled={!hasBroadcaster}
                      checked={isPriority}
                      onChange={(e) => setIsPriority(e.target.checked)}
                      className="w-5 h-5 accent-blue-600 cursor-pointer disabled:cursor-not-allowed"
                    />
                  </div>
                  {!hasBroadcaster && (
                    <p className="text-[7px] text-blue-400/50 mt-2 italic uppercase">
                      {lang === "es"
                        ? "Requiere Protocolo Alpha I (Evolución de Búnker)"
                        : "Requires Alpha I Protocol (Bunker Evolution)"}
                    </p>
                  )}
                </div>
                {/* --- SELECTOR DE FRECUENCIA CON TOOLTIP DE SISTEMA --- */}
                <div className="relative mt-8 mb-4">
                  <div className="flex gap-3">
                    {[
                      {
                        id: "CÓDIGO DE VALOR",
                        label: lang === "es" ? "CÓDIGO DE VALOR" : "VALUE CODE",
                        icon: "💠",
                        info:
                          lang === "es"
                            ? "Inyecta sabiduría o estrategias técnicas para expandir la base de datos."
                            : "Inject wisdom or technical strategies to expand the database.",
                      },
                      {
                        id: "PETICIÓN DE ENLACE",
                        label:
                          lang === "es" ? "PETICIÓN DE ENLACE" : "LINK REQUEST",
                        icon: "📡",
                        info:
                          lang === "es"
                            ? "Solicita soporte o conexión con otros nodos para resolver fallos."
                            : "Request support or connection with other nodes to resolve failures.",
                      },
                      {
                        id: "HITO DE PODER",
                        label:
                          lang === "es" ? "HITO DE PODER" : "POWER MILESTONE",
                        icon: "🏆",
                        info:
                          lang === "es"
                            ? "Evidencia de dominio real: resultados, facturación o conquistas."
                            : "Evidence of real dominance: results, billing, or conquests.",
                      },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        onMouseEnter={() =>
                          setHoveredCategory(cat.info || null)
                        }
                        onMouseLeave={() => setHoveredCategory(null)}
                        onClick={() => setPostCategory(cat.id || "")}
                        /* 🎨 AJUSTE DE TAMAÑO: Reducimos padding y escala */
                        className={`flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all duration-500 group ${
                          postCategory === cat.id
                            ? "bg-white/10 scale-105"
                            : "hover:bg-white/5 opacity-40 hover:opacity-100"
                        }`}
                      >
                        {/* Icono más pequeño (de 2xl a xl) */}
                        <span className="text-xl">{cat.icon}</span>

                        {/* Texto más compacto (de 10px a 8px) */}
                        <span
                          className={`text-[8px] font-black uppercase tracking-widest text-center leading-tight max-w-[60px] ${
                            postCategory === cat.id
                              ? "text-white"
                              : "text-gray-500"
                          }`}
                        >
                          {cat.label}
                        </span>

                        {postCategory === cat.id && (
                          <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse mt-0.5" />
                        )}
                      </button>
                    ))}
                  </div>

                  {/* VENTANA EMERGENTE DE PROTOCOLO (TOOLTIP) */}
                  <div
                    className={`absolute -top-16 left-0 right-0 p-4 bg-[#0a0a0a] border border-blue-500/30 rounded-2xl shadow-2xl transition-all duration-500 pointer-events-none z-50 ${
                      hoveredCategory
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-2"
                    }`}
                  >
                    <p className="text-[9px] text-blue-400 font-bold leading-relaxed italic uppercase tracking-tighter text-center">
                      <span className="text-white mr-2">
                        {"//"} {lang === "es" ? "PROTOCOLO_" : "PROTOCOL_"}
                      </span>
                      {hoveredCategory}
                    </p>
                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-[#0a0a0a] border-r border-b border-blue-500/30 rotate-45"></div>
                  </div>
                </div>
                <div className="flex justify-between items-center mt-6">
                  <div className="flex gap-2">
                    <span className="text-[10px] text-gray-600 font-black italic">
                      {lang === "es" ? "POTENCIA" : "POWER"}:{" "}
                      {stats.totalLikes * 10} ⚡
                    </span>
                  </div>

                  <button
                    onClick={handleCreatePost}
                    disabled={posting || !newPost.trim()}
                    className={`px-12 py-4 rounded-full font-black text-[11px] uppercase transition-all active:scale-95 ${
                      !newPost.trim()
                        ? "bg-white/5 text-gray-700 cursor-not-allowed"
                        : stats.totalLikes * 10 >= 500
                          ? "bg-purple-600 text-white shadow-[0_0_30px_rgba(168,85,247,0.4)] hover:bg-white hover:text-purple-600 animate-[pulse_4s_infinite_ease-in-out]"
                          : "bg-blue-600 text-white shadow-[0_0_30px_rgba(147,51,234,0.3)] hover:scale-105 animate-[pulse_4s_infinite_ease-in-out]"
                    }`}
                  >
                    {posting
                      ? lang === "es"
                        ? "Sincronizando..."
                        : "Syncing..."
                      : lang === "es"
                        ? "PUBLICAR TRANSMISIÓN"
                        : "POST TRANSMISSION"}
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* --- CONSOLA DE FILTRADO DE FRECUENCIAS --- */}
          <div className="flex items-center gap-4 mb-10 pb-4 border-b border-white/5 overflow-x-auto scrollbar-hide">
            <span className="text-[8px] font-black text-gray-600 uppercase tracking-[0.3em] italic mr-2 whitespace-nowrap">
              {lang === "es" ? "Filtrar Señal:" : "Filter Signal:"}
            </span>
            {[
              {
                id: "TODOS",
                label: lang === "es" ? "RED COMPLETA" : "FULL NETWORK",
              },
              {
                id: "CÓDIGO DE VALOR",
                label: lang === "es" ? "VALOR" : "VALUE",
              },
              {
                id: "PETICIÓN DE ENLACE",
                label: lang === "es" ? "ENLACES" : "LINKS",
              },
              {
                id: "HITO DE PODER",
                label: lang === "es" ? "PODER" : "POWER",
              },
            ].map((filter) => (
              <button
                key={filter.id}
                onClick={() => setFilterCategory(filter.id)}
                className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                  filterCategory === filter.id
                    ? "bg-blue-600/10 text-blue-500 border border-blue-500/30 shadow-[0_0_15px_rgba(168,85,247,0.1)]"
                    : "text-gray-600 hover:text-white"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="space-y-10">
            {posts
              .filter(
                (post: any) =>
                  filterCategory === "TODOS" ||
                  post.category === filterCategory,
              )
              .map((post: any) => {
                const postLikes = likes[post.id] || 0;
                const isLegendary = postLikes >= 10;

                return (
                  <article
                    key={post.id}
                    className={`relative p-12 rounded-[50px] shadow-2xl group transition-all duration-700 ${
                      post.category === "HITO DE PODER"
                        ? "bg-[#0a0a0a] border-2 border-amber-500/40 shadow-[0_0_40px_rgba(245,158,11,0.15)] scale-[1.01]"
                        : isLegendary
                          ? "bg-gradient-to-b from-[#0a0a0a] to-[#1a1a1a] border-2 border-yellow-500/50 shadow-[0_0_50px_rgba(234,179,8,0.15)] scale-[1.02]"
                          : "bg-[#080808] border border-white/5 hover:border-blue-500/20"
                    }`}
                  >
                    {/* ⚡ CONSOLA DE TIPOGRAFÍA ALPHA ⚡ */}
                    <div className="absolute top-8 right-12 flex gap-2 z-20">
                      <button
                        onClick={() => setFontSize("text-xl")}
                        className={`p-2 rounded-lg border transition-all text-[8px] font-black ${fontSize === "text-xl" ? "bg-blue-600 border-blue-400 text-white" : "bg-black border-white/10 text-gray-500 hover:text-white"}`}
                      >
                        A
                      </button>
                      <button
                        onClick={() => setFontSize("text-3xl")}
                        className={`p-2 rounded-lg border transition-all text-[10px] font-black ${fontSize === "text-3xl" ? "bg-blue-600 border-blue-400 text-white" : "bg-black border-white/10 text-gray-500 hover:text-white"}`}
                      >
                        A+
                      </button>
                      <button
                        onClick={() => setFontSize("text-5xl")}
                        className={`p-2 rounded-lg border transition-all text-[12px] font-black ${fontSize === "text-5xl" ? "bg-blue-600 border-blue-400 text-white" : "bg-black border-white/10 text-gray-500 hover:text-white"}`}
                      >
                        A++
                      </button>
                    </div>
                    <div className="mb-6 flex justify-start">
                      <span
                        className={`text-[7px] font-black px-4 py-1.5 border rounded-full uppercase tracking-[0.4em] italic shadow-lg transition-all duration-500 ${
                          post.category === "HITO DE PODER"
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                            : post.category === "PETICIÓN DE ENLACE"
                              ? "bg-purple-500/10 border-purple-500/30 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.2)]"
                              : "bg-blue-600/10 border-blue-500/20 text-blue-500 shadow-[0_0_15px_rgba(168,85,247,0.1)]"
                        }`}
                      >
                        {lang === "es"
                          ? post.category || "CÓDIGO DE VALOR"
                          : post.category === "PETICIÓN DE ENLACE"
                            ? "LINK REQUEST"
                            : post.category === "HITO DE PODER"
                              ? "POWER MILESTONE"
                              : "VALUE CODE"}
                      </span>
                    </div>
                    {/* Efecto de Rayos de Fondo para Posts Legendarios */}
                    {isLegendary && (
                      <div className="absolute inset-0 overflow-hidden rounded-[50px] pointer-events-none">
                        <div className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] bg-[radial-gradient(circle,rgba(234,179,8,0.05)_0%,transparent_70%)] animate-pulse"></div>
                      </div>
                    )}
                    <header className="flex justify-between items-start mb-10 text-xs font-black uppercase tracking-[0.2em] relative z-10">
                      <div className="flex items-center gap-5">
                        <div className="relative group/avatar">
                          <div
                            className={`absolute -inset-1 rounded-2xl blur opacity-30 group-hover/avatar:opacity-100 transition duration-1000 ${
                              isLegendary
                                ? "bg-yellow-500"
                                : post.author === "Admin"
                                  ? "bg-purple-600"
                                  : "bg-blue-600"
                            }`}
                          ></div>

                          <div className="relative w-14 h-14 bg-black border border-white/10 rounded-2xl flex items-center justify-center shadow-2xl overflow-hidden">
                            <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
                            <span
                              className={`relative text-xl font-black italic ${
                                isLegendary
                                  ? "text-yellow-500"
                                  : post.author === "Admin"
                                    ? "text-purple-500"
                                    : "text-blue-500"
                              }`}
                            >
                              {post.author?.[0]?.toUpperCase()}
                            </span>
                          </div>

                          <div className="absolute -bottom-2 -right-2 bg-white text-black text-[7px] font-black px-1.5 py-0.5 rounded-md rotate-12 shadow-lg z-10">
                            LVL {Math.floor(postLikes / 5) + 1}
                          </div>
                        </div>

                        <div>
                          <h4
                            className={`italic uppercase ${isLegendary ? "text-yellow-500" : "text-white"}`}
                          >
                            {post.author} {isLegendary && "✦"}
                          </h4>
                          {user && user.id !== post.author && (
                            <button
                              onClick={() => handleReportSignal(post.id)}
                              className="mt-1 text-yellow-500/20 hover:text-yellow-500 transition-all hover:scale-110 flex items-center gap-1 group/report"
                            >
                              <span className="text-[10px]">⚠️</span>
                              <span className="text-[7px] font-black tracking-[0.3em] opacity-0 group-hover/report:opacity-100 transition-all duration-500 italic">
                                {lang === "es"
                                  ? "REPORTAR FALLO DE SEÑAL"
                                  : "REPORT SIGNAL FAILURE"}
                              </span>
                            </button>
                          )}
                          <span
                            className={`text-[7px] font-black tracking-[0.4em] italic ${isLegendary ? "text-yellow-600 animate-pulse" : "text-blue-500 opacity-50"}`}
                          >
                            {isLegendary
                              ? lang === "es"
                                ? "TRANSMISIÓN LEGENDARIA"
                                : "LEGENDARY TRANSMISSION"
                              : lang === "es"
                                ? "Sincronizado"
                                : "Synchronized"}
                          </span>
                        </div>
                      </div>
                      {/* 🛡️ ARSENAL DE COMANDO: EDITAR Y BORRAR JUNTOS */}
                      <div className="flex gap-4 items-center">
                        {/* 1. BOTÓN DE EDITAR (Autor o Admin) */}
                        {(isAdmin || user?.id === post.author) && (
                          <button
                            onClick={() => handleEditPost(post)}
                            className="text-blue-500/40 hover:text-blue-500 transition-all hover:scale-110 uppercase text-[9px] font-black tracking-widest"
                          >
                            {lang === "es" ? "EDITAR" : "EDIT"}
                          </button>
                        )}

                        {/* 2. BOTÓN DE BORRAR (Admin) */}
                        {isAdmin && (
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="text-red-500/40 hover:text-red-500 transition-all hover:scale-110 uppercase text-[9px] font-black"
                          >
                            {lang === "es" ? "BORRAR" : "DELETE"}
                          </button>
                        )}
                      </div>{" "}
                      {/* <--- CIERRE CRÍTICO DEL DIV FLEX */}
                    </header>

                    <p
                      lang="es"
                      className={`italic leading-relaxed mb-12 font-medium tracking-tight relative z-10 transition-all duration-500 ${fontSize} ${
                        isLegendary
                          ? "text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]"
                          : "text-gray-300"
                      }`}
                    >
                      "{post.content}"
                    </p>
                    <button
                      onClick={() => handleLike(post.id)}
                      className={`px-8 py-3 rounded-2xl font-black text-xl transition-all active:scale-[0.8] border shadow-lg group/like flex items-center gap-3 ${
                        isLegendary
                          ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-500 shadow-yellow-500/10"
                          : "bg-white/5 border-white/5 text-blue-500 hover:bg-white/10"
                      }`}
                    >
                      <span
                        className={`transition-transform duration-300 inline-block ${
                          (likes[post.id] || 0) > 0
                            ? "scale-125 rotate-12"
                            : "group-hover/like:scale-110"
                        }`}
                      >
                        ⚡
                      </span>
                      <span className="tabular-nums">
                        {likes[post.id] || 0}
                      </span>
                    </button>
                    <div className="mt-14">
                      <Comments
                        postId={post.id}
                        isAdmin={isAdmin}
                        energyPoints={(stats?.totalLikes || 0) * 10} // Mantenemos tu multiplicador
                        lang={lang} // <--- El cable maestro conectado
                      />
                    </div>
                  </article>
                );
              })}
          </div>
        </section>

        {/* --- AQUÍ NACE EL RANKING --- */}
        <aside className="hidden lg:block w-80 sticky top-24">
          <div className="bg-[#080808] border border-white/10 rounded-[40px] p-8 shadow-2xl">
            <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-blue-500 italic mb-8">
              {lang === "es" ? "> TOP_NODOS_" : "> TOP_NODES_"}
            </h3>
            <div className="space-y-4">
              {Array.from(new Set(posts.map((p: any) => p.author)))
                .slice(0, 5)
                .map((name: any, i: number) => (
                  <div
                    key={name}
                    className="flex items-center justify-between p-4 bg-white/[0.02] border border-white/5 rounded-2xl"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600/20 text-blue-500 flex items-center justify-center text-[10px] font-black clip-path-hexagon">
                        {i + 1}
                      </div>
                      <p className="text-[10px] font-black uppercase italic text-white">
                        {name}
                      </p>
                    </div>
                    <p className="text-[10px] font-black italic text-blue-500">
                      {posts
                        .filter((p: any) => p.author === name)
                        .reduce(
                          (acc: number, p: any) => acc + (likes[p.id] || 0),
                          0,
                        ) * 10}
                      ⚡
                    </p>
                  </div>
                ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
