"use client";
import { tL } from "@/lib/languages";
import React from "react";

const TYPE_ICON: Record<string, string> = { PDF: "📂", LINK: "🔗", VIDEO: "🎬" };

export default function ResourcesModule({
  resources,
  userEnergy,
  isAdmin,
  user,
  community,

  lang,
  t,
  products,
  userOwnedProducts,
  unlockedResources,
  setIsResourceModalOpen,
  isResourceModalOpen,
  handleCreateResource,
  resourceTitle,
  setResourceTitle,
  resourceUrl,
  setResourceUrl,
  resourceType,
  setResourceType,
  energyRequired,
  setEnergyRequired,
  isUploadingResource,
  handlePurgeResource,
  ResourcePriceConsole,
  setActiveResource,
  setShowPaymentGateway,
  stats,
  spentEnergy,
  supabase,
  onOpenResource,
}: any) {
  const isOwnerOrAdmin = isAdmin || user?.id === community?.owner_id;
  const typeLabel = (k: string) =>
    k === "VIDEO" ? tL(lang, "Video", "Video") : k === "LINK" ? tL(lang, "Enlace", "Link") : tL(lang, "Documento", "Document");
  const field =
    "mt-1.5 w-full rounded-xl border border-white/10 bg-black/60 px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500";
  const list = resources || [];

  return (
    <section className="animate-in fade-in duration-500 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-white">{tL(lang, "Recursos", "Resources")}</h2>
          <p className="mt-1 text-sm text-gray-400">
            {tL(lang, "Guías, documentos y videos de la comunidad.", "Guides, documents and videos from the community.")}
          </p>
        </div>
        {isOwnerOrAdmin && !isResourceModalOpen && (
          <button
            onClick={() => setIsResourceModalOpen(true)}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            + {tL(lang, "Subir recurso", "Upload resource")}
          </button>
        )}
      </header>

      {/* Formulario para subir (solo dueño / admin) */}
      {isOwnerOrAdmin && isResourceModalOpen && (
        <form
          onSubmit={handleCreateResource}
          className="space-y-5 rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8"
        >
          <h3 className="font-display text-xl font-bold text-white">{tL(lang, "Nuevo recurso", "New resource")}</h3>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="block text-[13px] text-gray-400">
              {tL(lang, "Título", "Title")}
              <input
                className={field}
                placeholder={tL(lang, "Ej: Guía para empezar", "Ex: Getting started guide")}
                value={resourceTitle}
                onChange={(e) => setResourceTitle(e.target.value)}
                required
              />
            </label>
            <label className="block text-[13px] text-gray-400">
              {tL(lang, "Enlace del archivo (URL)", "File link (URL)")}
              <input
                className={field}
                placeholder="https://drive.google.com/..."
                value={resourceUrl}
                onChange={(e) => setResourceUrl(e.target.value)}
                required
              />
            </label>
            <label className="block text-[13px] text-gray-400">
              {tL(lang, "Energía para abrir (⚡, 0 = gratis)", "Energy to open (⚡, 0 = free)")}
              <input
                type="number"
                min={0}
                className={field}
                value={energyRequired}
                onChange={(e) => setEnergyRequired(Number(e.target.value))}
              />
            </label>
            <label className="block text-[13px] text-gray-400">
              {tL(lang, "Tipo", "Type")}
              <select className={`${field} cursor-pointer`} value={resourceType} onChange={(e) => setResourceType(e.target.value)}>
                <option value="PDF">{tL(lang, "Documento (PDF)", "Document (PDF)")}</option>
                <option value="LINK">{tL(lang, "Enlace", "Link")}</option>
                <option value="VIDEO">{tL(lang, "Video", "Video")}</option>
              </select>
            </label>
          </div>
          <p className="text-[12px] text-gray-500">
            {tL(lang, "El precio en dinero lo pones después con “Editar nombre y precio”.", "You can set a money price afterwards with “Edit name and price”.")}
          </p>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={isUploadingResource}
              className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
            >
              {isUploadingResource ? tL(lang, "Guardando…", "Saving…") : tL(lang, "Guardar recurso", "Save resource")}
            </button>
            <button
              type="button"
              onClick={() => setIsResourceModalOpen(false)}
              className="rounded-xl border border-white/10 px-6 text-sm text-gray-400 transition hover:text-white"
            >
              {tL(lang, "Cancelar", "Cancel")}
            </button>
          </div>
        </form>
      )}

      {list.length === 0 && (
        <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center">
          <p className="text-4xl">📚</p>
          <p className="mt-3 font-display text-lg font-bold text-white">
            {tL(lang, "Todavía no hay recursos", "No resources yet")}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            {isOwnerOrAdmin
              ? tL(lang, "Sube el primero: una guía, un PDF o un video.", "Upload the first one: a guide, a PDF or a video.")
              : tL(lang, "Cuando el creador suba material, aparecerá aquí.", "When the creator uploads material, it will show up here.")}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {list.map((res: any, idx: number) => {
          const linkedProduct = (products || []).find((p: any) => p.id === res.id);
          const currentPrice = Number(linkedProduct ? linkedProduct.price : 0) || 0;
          const energyCost = Number(res.energy_required || 0);
          const isBoughtWithEnergy = (unlockedResources || []).includes(res.id);
          const hasBought = (userOwnedProducts || []).includes(res.id);
          const isFreeResource = !(energyCost > 0) && !(currentPrice > 0);
          const isForbidden = !isOwnerOrAdmin && !hasBought && !isBoughtWithEnergy && !isFreeResource;
          const missing = Math.max(0, energyCost - Number(userEnergy || 0));
          const pct = energyCost > 0 ? Math.min(100, (Number(userEnergy || 0) / energyCost) * 100) : 100;

          return (
            <article
              key={res.id}
              className="smoke-card flex flex-col rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 transition hover:border-white/20"
            >
              <div className="flex items-start gap-4">
                {/* 💨 Carpeta con humo morado/verde en movimiento */}
                <div
                  className={`smoke-tile ${isForbidden ? "smoke-tile--locked" : ""} h-[72px] w-[72px] shrink-0 rounded-2xl text-[32px]`}
                  style={{ ["--smoke-delay" as any]: `${-(idx % 5) * 1.7}s` }}
                  aria-hidden
                >
                  <span className="smoke-blob smoke-blob--a" />
                  <span className="smoke-blob smoke-blob--b" />
                  <span className="smoke-blob smoke-blob--c" />
                  <span className="smoke-swirl" />
                  <span className="smoke-icon">{isForbidden ? "🔒" : TYPE_ICON[res.file_type] || "📂"}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-lg font-bold leading-snug text-white break-words">{res.title}</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="rounded-full bg-white/5 px-2.5 py-1 text-gray-400">{typeLabel(res.file_type)}</span>
                    {isFreeResource ? (
                      <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-400">
                        {tL(lang, "Gratis", "Free")}
                      </span>
                    ) : (
                      <>
                        {currentPrice > 0 && (
                          <span className="rounded-full bg-white/5 px-2.5 py-1 font-medium text-white">US${currentPrice}</span>
                        )}
                        {energyCost > 0 && (
                          <span className="rounded-full bg-amber-500/10 px-2.5 py-1 font-medium text-amber-300">
                            ⚡{energyCost.toLocaleString(lang === "en" ? "en-US" : "es-CO")}
                          </span>
                        )}
                      </>
                    )}
                    {!isForbidden && !isFreeResource && !isOwnerOrAdmin && (
                      <span className="text-emerald-400">✓ {tL(lang, "Ya es tuyo", "It's yours")}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Progreso de energía cuando aún no alcanza */}
              {isForbidden && energyCost > 0 && missing > 0 && (
                <div className="mt-5">
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 text-[12px] text-gray-400">
                    {tL(lang, "Te faltan {n} ⚡ para abrirlo con energía", "You need {n} more ⚡ to open it with energy").replace(
                      "{n}",
                      missing.toLocaleString(lang === "en" ? "en-US" : "es-CO"),
                    )}
                  </p>
                </div>
              )}

              <div className="mt-auto pt-6">
                {!isForbidden ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!user) {
                        window.location.href = "/login";
                        return;
                      }
                      onOpenResource?.(res);
                    }}
                    className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
                  >
                    {tL(lang, "Abrir", "Open")} ↗
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (!user) {
                        window.location.href = "/login";
                        return;
                      }
                      setActiveResource({ ...res, price: currentPrice });
                      setShowPaymentGateway(true);
                    }}
                    className="w-full rounded-xl bg-white py-3 text-sm font-semibold text-black transition hover:bg-gray-200"
                  >
                    {currentPrice > 0 && energyCost > 0
                      ? tL(lang, "Desbloquear · ${p} o ⚡{e}", "Unlock · ${p} or ⚡{e}")
                          .replace("{p}", String(currentPrice))
                          .replace("{e}", String(energyCost))
                      : currentPrice > 0
                        ? tL(lang, "Comprar acceso · ${p}", "Buy access · ${p}").replace("{p}", String(currentPrice))
                        : tL(lang, "Desbloquear con ⚡{e}", "Unlock with ⚡{e}").replace("{e}", String(energyCost))}
                  </button>
                )}

                {isOwnerOrAdmin && (
                  <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-t border-white/5 pt-4">
                    <div className="min-w-0 flex-1">
                      <ResourcePriceConsole
                        res={{ ...res, price: currentPrice }}
                        isAdmin={isAdmin}
                        user={user}
                        community={community}
                        supabase={supabase}
                        lang={lang}
                        onUpdate={() => window.location.reload()}
                      />
                    </div>
                    <button
                      onClick={() => handlePurgeResource(res.id)}
                      className="mt-3 text-[13px] text-red-400/70 transition hover:text-red-400"
                    >
                      {tL(lang, "Eliminar", "Delete")}
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
