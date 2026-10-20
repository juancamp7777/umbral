"use client";
import { tL } from "@/lib/languages";
import React from "react";

function timeAgo(iso: string, lang: string): string {
  const t = new Date(iso).getTime();
  if (!iso || isNaN(t)) return "";
  const m = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (m < 1) return tL(lang, "ahora", "now");
  if (m < 60) return tL(lang, "hace {n} min", "{n} min ago").replace("{n}", String(m));
  const h = Math.round(m / 60);
  if (h < 24) return tL(lang, "hace {n} h", "{n} h ago").replace("{n}", String(h));
  const d = Math.round(h / 24);
  if (d < 30) return tL(lang, "hace {n} d", "{n} d ago").replace("{n}", String(d));
  return new Date(iso).toLocaleDateString(lang === "en" ? "en-US" : "es-CO", { day: "numeric", month: "short", year: "numeric" });
}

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
        <section className="flex-1 space-y-6 w-full">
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

          {/* Filtros + tamaño de letra */}
          <div className="flex flex-wrap items-center justify-between gap-3">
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
            <div className="flex items-center gap-1 rounded-full border border-white/10 p-1" role="group" aria-label={tL(lang, "Tamaño de letra", "Text size")}>
              {[
                ["text-xl", "A", "text-[12px]"],
                ["text-3xl", "A", "text-[14px]"],
                ["text-5xl", "A", "text-[17px]"],
              ].map(([k, l, sz]) => (
                <button
                  key={k}
                  onClick={() => setFontSize(k)}
                  aria-pressed={fontSize === k}
                  className={`h-8 w-8 rounded-full font-semibold transition ${sz} ${fontSize === k ? "bg-white text-black" : "text-gray-400 hover:text-white"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-5">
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
                    className={`relative rounded-3xl border p-6 md:p-8 transition ${
                      isLegendary
                        ? "border-amber-400/40 bg-gradient-to-b from-amber-400/[0.06] to-[#0b0b0f] shadow-[0_0_40px_-12px_rgba(251,191,36,0.35)]"
                        : post.category === "HITO DE PODER"
                          ? "border-amber-500/25 bg-[#0b0b0f]"
                          : "border-white/10 bg-[#0b0b0f] hover:border-white/20"
                    }`}
                  >
                    <header className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-bold ${
                            isLegendary ? "bg-amber-400/15 text-amber-300" : "bg-blue-600/15 text-blue-200"
                          }`}
                        >
                          {post.author?.[0]?.toUpperCase() || "?"}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-[15px] font-bold text-white">{post.author}</p>
                          <p className="text-[12px] text-gray-500">
                            {timeAgo(post.created_at, lang)}
                            {isLegendary && <span className="text-amber-300"> · ⭐ {tL(lang, "Destacada por la comunidad", "Community favorite")}</span>}
                          </p>
                        </div>
                      </div>
                      {(() => {
                        const c = CATEGORIES.find((x) => x.id === post.category) || CATEGORIES[0];
                        return (
                          <span className={`shrink-0 rounded-full border px-3 py-1 text-[12px] font-medium ${c.on}`}>
                            {c.icon} {tL(lang, c.es, c.en)}
                          </span>
                        );
                      })()}
                    </header>

                    <p className={`mt-5 max-w-prose whitespace-pre-line break-words leading-relaxed text-gray-100 ${bodySize[fontSize] || bodySize["text-3xl"]}`}>
                      {post.content}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                      <button
                        onClick={() => handleLike(post.id)}
                        aria-pressed={!!myLikes?.has?.(post.id)}
                        aria-label={tL(lang, "Me gusta", "Like")}
                        className={`group/like flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition active:scale-95 ${
                          myLikes?.has?.(post.id)
                            ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                            : "border-white/10 text-gray-400 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        <span className={`inline-block transition-transform ${myLikes?.has?.(post.id) ? "scale-110" : "grayscale group-hover/like:grayscale-0"}`} aria-hidden>
                          ⚡
                        </span>
                        <span className="tabular-nums">{likes[post.id] || 0}</span>
                      </button>

                      <div className="flex items-center gap-4 text-[13px]">
                        {user && post.author_id !== user.id && (
                          <button onClick={() => handleReportSignal(post.id)} className="text-gray-600 hover:text-amber-300">
                            {tL(lang, "Reportar", "Report")}
                          </button>
                        )}
                        {(isAdmin || (post.author_id && user?.id === post.author_id)) && (
                          <button onClick={() => handleEditPost(post)} className="text-gray-400 hover:text-white">
                            {tL(lang, "Editar", "Edit")}
                          </button>
                        )}
                        {(isAdmin || user?.id === community?.owner_id) && (
                          <button onClick={() => handleDeletePost(post.id)} className="text-red-400/70 hover:text-red-400">
                            {tL(lang, "Borrar", "Delete")}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 border-t border-white/5 pt-5">
                      <Comments postId={post.id} isAdmin={isAdmin} energyPoints={(stats?.totalLikes || 0) * 10} lang={lang} />
                    </div>
                  </article>
                );
              })}
          </div>
        </section>

        {/* --- AQUÍ NACE EL RANKING --- */}
        <aside className="hidden lg:block w-80 sticky top-24">
          <div className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6">
            <h3 className="font-display text-lg font-bold leading-tight text-white">
              {tL(lang, "Ranking de la comunidad", "Community ranking")}
            </h3>
            <p className="mt-1 mb-5 text-[12px] text-gray-500">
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
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-bold tabular-nums ${row.pos === 1 ? "bg-amber-400 text-black" : row.pos === 2 ? "bg-gray-300 text-black" : row.pos === 3 ? "bg-amber-700 text-white" : "bg-white/5 text-gray-300"}`}>
                    {row.pos}
                  </div>
                  <p className="min-w-0 flex-1 truncate text-[12px] font-bold text-white" title={row.display_name}>
                    {row.display_name}
                  </p>
                  <p className="shrink-0 text-[12px] font-semibold text-amber-300 tabular-nums">⚡ {row.earned}</p>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
