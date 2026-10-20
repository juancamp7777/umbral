"use client";
import { tL } from "@/lib/languages";
import React from "react";

// Tipos de publicación. El "id" es el valor que ya está guardado en la base de datos: no cambiarlo.
const CATEGORIES = [
  {
    id: "CÓDIGO DE VALOR",
    icon: "💡",
    es: "Aporte",
    en: "Insight",
    plEs: "Aportes",
    plEn: "Insights",
    hintEs: "Comparte algo que sabes: un consejo, una estrategia o un recurso.",
    hintEn: "Share something you know: a tip, a strategy or a resource.",
    on: "border-blue-500/40 bg-blue-600/15 text-blue-200",
  },
  {
    id: "PETICIÓN DE ENLACE",
    icon: "🙋",
    es: "Pregunta",
    en: "Question",
    plEs: "Preguntas",
    plEn: "Questions",
    hintEs: "Pide ayuda o una opinión a la comunidad.",
    hintEn: "Ask the community for help or an opinion.",
    on: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
  },
  {
    id: "HITO DE PODER",
    icon: "🏆",
    es: "Logro",
    en: "Win",
    plEs: "Logros",
    plEn: "Wins",
    hintEs: "Cuenta un resultado: una venta, una meta cumplida, un avance.",
    hintEn: "Share a result: a sale, a goal reached, a step forward.",
    on: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  },
];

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
  myLikes,
  leaderboard,
}: any) {
  // Tamaño del texto de las publicaciones: legible (antes "A+" era un text-3xl en cursiva).
  const bodySize: Record<string, string> = {
    "text-xl": "text-[16px] md:text-[17px]",
    "text-3xl": "text-[18px] md:text-[19px]",
    "text-5xl": "text-[21px] md:text-[23px]",
  };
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
            <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 md:p-8 transition focus-within:border-blue-500/40">
              <p className="mb-3 text-sm font-semibold text-blue-300">
                {tL(lang, "Comparte con la comunidad", "Share with the community")}
              </p>

              <textarea
                className="w-full resize-none bg-transparent text-[17px] leading-relaxed text-white outline-none placeholder:text-gray-600"
                placeholder={tL(lang, "Escribe algo…", "Write something…")}
                rows={3}
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
              />

              {/* Tipo de publicación (los ids se guardan tal cual en la base de datos) */}
              <div className="mt-5">
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={tL(lang, "Tipo de publicación", "Post type")}>
                  {CATEGORIES.map((cat) => {
                    const on = postCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setPostCategory(cat.id)}
                        className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                          on ? cat.on : "border-white/10 text-gray-400 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        <span>{cat.icon}</span>
                        {tL(lang, cat.es, cat.en)}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[13px] text-gray-500">
                  {(() => {
                    const c = CATEGORIES.find((x) => x.id === postCategory) || CATEGORIES[0];
                    return tL(lang, c.hintEs, c.hintEn);
                  })()}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/5 pt-5">
                {/* Destacar: solo con la mejora Alpha I del Arsenal */}
                <label
                  className={`flex items-center gap-3 text-sm ${hasBroadcaster ? "cursor-pointer text-gray-300" : "cursor-not-allowed text-gray-600"}`}
                  title={hasBroadcaster ? "" : tL(lang, "Se activa con la mejora Alpha I del Arsenal", "Unlocks with the Alpha I upgrade in the Arsenal")}
                >
                  <span className="relative inline-flex">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      disabled={!hasBroadcaster}
                      checked={!!isPriority}
                      onChange={(e) => setIsPriority(e.target.checked)}
                    />
                    <span className="h-6 w-11 rounded-full bg-white/10 transition peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-400" />
                    <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition peer-checked:translate-x-5" />
                  </span>
                  <span>
                    {hasBroadcaster ? "📣 " : "🔒 "}
                    {tL(lang, "Destacar publicación", "Highlight post")}
                    {!hasBroadcaster && (
                      <span className="block text-[12px] text-gray-600">
                        {tL(lang, "Se activa con la mejora Alpha I del Arsenal", "Unlocks with the Alpha I upgrade in the Arsenal")}
                      </span>
                    )}
                  </span>
                </label>

                <div className="flex items-center gap-4">
                  <span className="hidden text-[13px] text-amber-300/80 sm:inline">+10⚡ {tL(lang, "por publicar", "for posting")}</span>
                  <button
                    onClick={handleCreatePost}
                    disabled={posting || !newPost.trim()}
                    className="rounded-xl bg-blue-600 px-8 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 active:scale-95 disabled:cursor-not-allowed disabled:bg-white/5 disabled:text-gray-600"
                  >
                    {posting ? tL(lang, "Publicando…", "Posting…") : tL(lang, "Publicar", "Post")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Filtros */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide" role="tablist" aria-label={tL(lang, "Filtrar publicaciones", "Filter posts")}>
            {[{ id: "TODOS", icon: "", es: "Todo", en: "All" }, ...CATEGORIES.map((c) => ({ id: c.id, icon: c.icon, es: c.plEs, en: c.plEn }))].map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={filterCategory === f.id}
                onClick={() => setFilterCategory(f.id)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                  filterCategory === f.id ? "bg-white text-black" : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {f.icon ? `${f.icon} ` : ""}
                {tL(lang, f.es, f.en)}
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
                      {(() => {
                        const c = CATEGORIES.find((x) => x.id === post.category) || CATEGORIES[0];
                        return (
                          <span className={`rounded-full border px-3 py-1 text-[12px] font-medium ${c.on}`}>
                            {c.icon} {tL(lang, c.es, c.en)}
                          </span>
                        );
                      })()}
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

                        </div>

                        <div>
                          <h4
                            className={`italic uppercase ${isLegendary ? "text-yellow-500" : "text-white"}`}
                          >
                            {post.author} {isLegendary && "✦"}
                          </h4>
                          {user && post.author_id !== user.id && (
                            <button
                              onClick={() => handleReportSignal(post.id)}
                              className="mt-1 text-yellow-500/20 hover:text-yellow-500 transition-all hover:scale-110 flex items-center gap-1 group/report"
                            >
                              <span className="text-[10px]">⚠️</span>
                              <span className="text-[7px] font-black tracking-[0.3em] opacity-0 group-hover/report:opacity-100 transition-all duration-500 italic">
                                {tL(lang, "REPORTAR FALLO DE SEÑAL", "REPORT SIGNAL FAILURE")}
                              </span>
                            </button>
                          )}
                          <span
                            className={`text-[7px] font-black tracking-[0.4em] italic ${isLegendary ? "text-yellow-600 animate-pulse" : "text-blue-500 opacity-50"}`}
                          >
                            {isLegendary
                              ? tL(lang, "TRANSMISIÓN LEGENDARIA", "LEGENDARY TRANSMISSION")
                              : tL(lang, "Sincronizado", "Synchronized")}
                          </span>
                        </div>
                      </div>
                      {/* 🛡️ ARSENAL DE COMANDO: EDITAR Y BORRAR JUNTOS */}
                      <div className="flex gap-4 items-center">
                        {/* 1. BOTÓN DE EDITAR (Autor o Admin) */}
                        {(isAdmin || (post.author_id && user?.id === post.author_id)) && (
                          <button
                            onClick={() => handleEditPost(post)}
                            className="text-blue-500/40 hover:text-blue-500 transition-all hover:scale-110 uppercase text-[9px] font-black tracking-widest"
                          >
                            {tL(lang, "EDITAR", "EDIT")}
                          </button>
                        )}

                        {/* 2. BOTÓN DE BORRAR (Admin o dueño de la comunidad) */}
                        {(isAdmin || user?.id === community?.owner_id) && (
                          <button
                            onClick={() => handleDeletePost(post.id)}
                            className="text-red-500/40 hover:text-red-500 transition-all hover:scale-110 uppercase text-[9px] font-black"
                          >
                            {tL(lang, "BORRAR", "DELETE")}
                          </button>
                        )}
                      </div>{" "}
                      {/* <--- CIERRE CRÍTICO DEL DIV FLEX */}
                    </header>

                    <p
                      className={`whitespace-pre-line break-words leading-relaxed mb-12 max-w-prose relative z-10 transition-all duration-300 ${bodySize[fontSize] || bodySize["text-3xl"]} ${
                        isLegendary
                          ? "text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]"
                          : "text-gray-200"
                      }`}
                    >
                      {post.content}
                    </p>
                    <button
                      onClick={() => handleLike(post.id)}
                      aria-pressed={!!myLikes?.has?.(post.id)}
                      aria-label={tL(lang, "Me gusta", "Like")}
                      className={`px-8 py-3 rounded-2xl font-black text-xl transition-all active:scale-[0.8] border shadow-lg group/like flex items-center gap-3 ${
                        isLegendary
                          ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-500 shadow-yellow-500/10"
                          : "bg-white/5 border-white/5 text-blue-500 hover:bg-white/10"
                      }`}
                    >
                      <span
                        className={`transition-transform duration-300 inline-block ${
                          myLikes?.has?.(post.id)
                            ? "scale-125 rotate-12"
                            : "grayscale opacity-60 group-hover/like:scale-110 group-hover/like:grayscale-0 group-hover/like:opacity-100"
                        }`}
                        aria-hidden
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
            <h3 className="font-display text-lg font-bold text-white mb-8">
              {tL(lang, "Ranking de la comunidad", "Community ranking")}
            </h3>
            <p className="-mt-6 mb-6 text-[10px] text-gray-500">
              {tL(lang, "Energía ganada aquí en los últimos 30 días", "Energy earned here in the last 30 days")}
            </p>
            <ol className="space-y-3">
              {(leaderboard || []).length === 0 && (
                <li className="rounded-2xl border border-dashed border-white/10 p-4 text-center text-[11px] leading-relaxed text-gray-500">
                  {tL(lang, "Todavía nadie suma energía aquí. Publica o da likes para aparecer.", "No one has earned energy here yet. Post or like to show up.")}
                </li>
              )}
              {(leaderboard || []).map((row: any) => (
                <li
                  key={row.user_id}
                  className={`flex items-center gap-3 p-3 rounded-2xl border ${
                    row.user_id === user?.id ? "bg-blue-500/10 border-blue-400/30" : "bg-white/[0.02] border-white/5"
                  }`}
                >
                  <div className="w-8 h-8 shrink-0 bg-blue-600/20 text-blue-400 flex items-center justify-center text-[11px] font-black clip-path-hexagon tabular-nums">
                    {row.pos}
                  </div>
                  <p className="min-w-0 flex-1 truncate text-[12px] font-bold text-white" title={row.display_name}>
                    {row.display_name}
                  </p>
                  <p className="shrink-0 text-[11px] font-black text-blue-400 tabular-nums">⚡ {row.earned}</p>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
