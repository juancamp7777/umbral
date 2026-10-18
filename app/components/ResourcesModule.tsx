"use client";
import React from "react";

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
}: any) {
  return (
    <section className="animate-in fade-in slide-in-from-bottom-8 duration-1000 space-y-16">
      {/* CABECERA DE LA BÓVEDA (ESTO ES EL HEADER QUE FALTABA) */}
      {/* CABECERA DE LA BÓVEDA */}
      <header className="text-center mb-16 relative">
        <div className="absolute inset-x-0 -top-20 h-40 bg-blue-600/5 blur-[100px] rounded-full -z-10 animate-pulse" />
        <h3
          lang="es" // <--- Añade esto aquí también
          className="relative z-10 text-[12px] font-black uppercase tracking-[0.9em] text-blue-500 mb-2 drop-shadow-[0_0_15px_rgba(168,85,247,0.4)] italic"
        >
          {t.vaultTitle}
        </h3>
        <p className="text-gray-600 text-[9px] font-bold uppercase tracking-widest italic opacity-60">
          {lang === "es" ? "Protocolos de soberanía" : "Sovereignty protocols"}
        </p>
      </header>

      {/* CONSOLA DE CARGA (FORMULARIO) */}
      {(isAdmin || user?.id === community?.owner_id) && (
        <div className="mb-16 p-[1px] bg-gradient-to-r from-blue-900/20 via-blue-500/20 to-blue-900/20 rounded-[40px]">
          <div className="bg-[#0a0a0a] p-10 rounded-[39px] border border-white/5 shadow-2xl relative overflow-hidden group">
            {!isResourceModalOpen ? (
              <button
                onClick={() => setIsResourceModalOpen(true)}
                className="w-full py-8 border-2 border-dashed border-blue-600/20 rounded-3xl text-[11px] font-black text-blue-400 uppercase tracking-[0.5em] hover:bg-blue-600/10 hover:border-blue-500/40 transition-all italic shadow-inner"
              >
                ➕{" "}
                {lang === "es"
                  ? "+ SUBIR NUEVO PROTOCOLO AL UMBRAL"
                  : "+ UPLOAD NEW PROTOCOL TO THRESHOLD"}
              </button>
            ) : (
              <form
                onSubmit={handleCreateResource}
                className="space-y-8 animate-in zoom-in duration-300"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[8px] font-black text-blue-500 uppercase tracking-widest ml-2">
                      {lang === "es" ? "Título del Material" : "Material Title"}
                    </label>
                    <input
                      className="bg-black border border-white/10 p-5 rounded-2xl text-xs w-full text-white outline-none focus:border-blue-600 transition-all italic shadow-inner"
                      placeholder={
                        lang === "es"
                          ? "Ej: Manual de Inversión Soberana"
                          : "Ex: Sovereign Investment Manual"
                      }
                      value={resourceTitle}
                      onChange={(e) => setResourceTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black text-blue-500 uppercase tracking-widest ml-2">
                      {lang === "es"
                        ? "Enlace de Transmisión (URL)"
                        : "Broadcast Link (URL)"}
                    </label>
                    <input
                      className="bg-black border border-white/10 p-5 rounded-2xl text-xs w-full text-white outline-none focus:border-blue-600 transition-all shadow-inner"
                      placeholder="https://drive.google.com/..."
                      value={resourceUrl}
                      onChange={(e) => setResourceUrl(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black text-blue-500 uppercase tracking-widest ml-2">
                      {lang === "es"
                        ? "Frecuencia Requerida (⚡)"
                        : "Required Frequency (⚡)"}
                    </label>
                    <input
                      type="number"
                      className="bg-black border border-white/10 p-5 rounded-2xl text-xs w-full text-white outline-none focus:border-blue-600 transition-all font-black"
                      placeholder={
                        lang === "es"
                          ? "Energía mínima (Ej: 100)"
                          : "Minimum Energy (Ex: 100)"
                      }
                      value={energyRequired}
                      onChange={(e) =>
                        setEnergyRequired(Number(e.target.value))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black text-blue-500 uppercase tracking-widest ml-2">
                      {lang === "es"
                        ? "Naturaleza del Archivo"
                        : "Archive Nature"}
                    </label>
                    <select
                      className="bg-black border border-white/10 p-5 rounded-2xl text-xs w-full text-gray-400 outline-none focus:border-blue-600 transition-all italic cursor-pointer appearance-none"
                      value={resourceType}
                      onChange={(e) => setResourceType(e.target.value)}
                    >
                      <option value="PDF">
                        {lang === "es" ? "DOCUMENTO PDF" : "PDF DOCUMENT"}
                      </option>
                      <option value="LINK">
                        {lang === "es" ? "PORTAL EXTERNO" : "EXTERNAL GATEWAY"}
                      </option>
                      <option value="VIDEO">
                        {lang === "es"
                          ? "TRANSMISIÓN VIDEO"
                          : "VIDEO BROADCAST"}
                      </option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-4 pt-6 border-t border-white/[0.03]">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white py-5 rounded-2xl font-black text-[11px] uppercase tracking-[0.3em] hover:bg-white hover:text-black transition-all"
                  >
                    {lang === "es" ? "ENCRIPTAR Y GUARDAR" : "ENCRYPT AND SAVE"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsResourceModalOpen(false)}
                    className="px-10 border border-white/10 rounded-2xl text-[10px] font-black text-gray-500 uppercase hover:text-white transition-all"
                  >
                    {lang === "es" ? "ABORTAR" : "ABORT"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* LISTA DE RECURSOS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {resources.map((res: any) => {
          const linkedProduct = products.find((p: any) => p.id === res.id);
          const currentPrice = linkedProduct ? linkedProduct.price : 0;
          const isBoughtWithEnergy = unlockedResources.includes(res.id);

          // 🛡️ EL CANDADO ORIGINAL (Volvemos a la base madre)
          const isForbidden =
            res.energy_required > userEnergy &&
            !isAdmin &&
            user?.id !== community?.owner_id &&
            !isBoughtWithEnergy;

          // 2. IDENTIFICACIÓN DE AUTORIDAD SOBRE EL PRODUCTO
          const isOwnerOrAdmin = isAdmin || user?.id === community?.owner_id;
          const hasBought = userOwnedProducts.includes(res.id);

          return (
            <div
              key={res.id}
              className={`group relative p-[1px] rounded-[40px] transition-all duration-700 ${
                isForbidden
                  ? "bg-red-900/10 opacity-40 grayscale"
                  : "bg-white/10 hover:bg-blue-600/20 hover:scale-[1.02] shadow-2xl"
              }`}
            >
              <div className="bg-[#080808] p-10 rounded-[39px] h-full relative overflow-hidden flex flex-col justify-between border border-white/5">
                {/* --- CABECERA DEL RECURSO CON HUMO MORADO --- */}
                <div className="flex items-center gap-6 mb-8 relative z-10">
                  <div
                    className={`w-20 h-20 rounded-[25px] flex items-center justify-center text-4xl shadow-2xl transition-all ghost-folder relative ${
                      isForbidden
                        ? "bg-red-950/20 text-red-500 opacity-50"
                        : "bg-purple-900/40 text-purple-400 border border-purple-500/40 shadow-[0_0_40px_rgba(168,85,247,0.3)]"
                    }`}
                  >
                    {/* 💨 CAPAS DE BRUMA DE ULTRATUMBA (Liberadas) */}
                    {!isForbidden && (
                      <>
                        {/* Capa de fondo expansiva */}
                        <div
                          className="bruma-ultratumba"
                          style={{
                            animationDelay: "0s",
                            zIndex: -1,
                            width: "250%", // Aumentamos el alcance
                            height: "250%",
                          }}
                        ></div>
                        {/* Capa superior de interferencia */}
                        <div
                          className="bruma-ultratumba"
                          style={{
                            animationDelay: "2.5s",
                            transform: "scale(1.3) translate(5px, 5px)",
                            zIndex: -1,
                          }}
                        ></div>
                        {/* Núcleo de energía neón */}
                        <div className="absolute inset-0 bg-purple-500/20 blur-2xl animate-pulse"></div>
                      </>
                    )}

                    {/* ICONO CON AUTORIDAD VISUAL */}
                    <span className="relative z-10 drop-shadow-[0_0_20px_rgba(168,85,247,0.9)]">
                      {isForbidden
                        ? "🚫"
                        : res.file_type === "VIDEO"
                          ? "🎬"
                          : "📂"}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h4
                      lang="es"
                      className={`text-base font-black uppercase tracking-widest italic drop-shadow-[0_0_10px_rgba(168,85,247,0.3)] ${
                        isForbidden ? "text-gray-600" : "text-white"
                      }`}
                    >
                      {isForbidden
                        ? lang === "es"
                          ? "Frecuencia Bloqueada"
                          : "Frequency Blocked"
                        : res.title}
                    </h4>

                    {/* LÍNEA 1: BARRA DE ENERGÍA */}
                    <div className="mt-2 flex items-center gap-3">
                      <span className="text-[7px] font-black text-blue-500/50 uppercase tracking-[0.2em]">
                        {res.file_type}
                      </span>
                      <div className="h-1 flex-1 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-1000 ${isForbidden ? "bg-red-600" : "bg-blue-600"}`}
                          style={{
                            // Reemplaza esa línea por esta:
                            width: `${Math.min(100, (userEnergy / (res.energy_required || 1)) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="text-[7px] font-black text-white/40">
                        {res.energy_required} {t.energyRequired}
                      </span>
                    </div>
                    {/* ⚡ EL SENSOR DE FRECUENCIA REAL */}
                    <p className="text-[9px] font-black uppercase italic tracking-widest">
                      {!isForbidden ? (
                        <span className="text-emerald-500">
                          ⚡{" "}
                          {lang === "es"
                            ? "FRECUENCIA SINCRONIZADA"
                            : "FREQUENCY_SYNCHRONIZED"}
                        </span>
                      ) : (
                        <span className="text-red-500/60">
                          ⚠️{" "}
                          {lang === "es"
                            ? `FRECUENCIA INSUFICIENTE (TIENES ${userEnergy}⚡)`
                            : `INSUFFICIENT FREQUENCY (YOU HAVE ${userEnergy}⚡)`}
                        </span>
                      )}
                    </p>

                    {/* LÍNEA 2: LA LLAVE MAESTRA (Sincronizada y con espacio propio) */}
                    <div className="mt-4">
                      <ResourcePriceConsole
                        res={res}
                        isAdmin={isAdmin}
                        user={user}
                        community={community}
                        supabase={supabase}
                        lang={lang}
                        onUpdate={() => {
                          // Esta función debe refrescar los datos después de recalibrar
                          window.location.reload();
                        }}
                      />
                    </div>
                  </div>{" "}
                  {/* CIERRE flex-1 */}
                </div>{" "}
                {/* CIERRE Cabecera */}
                {/* --- BOTONES DE ACCIÓN --- */}
                <div className="mt-4 relative z-10">
                  {/* 🛡️ FILTRO 1: SOBERANÍA TOTAL (Dueño, Admin o Compra confirmada) */}
                  {hasBought || isOwnerOrAdmin || isBoughtWithEnergy ? (
                    <a
                      href={res.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-4 bg-emerald-600 text-white rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] flex items-center justify-center gap-2 hover:bg-white hover:text-black transition-all shadow-xl shadow-emerald-900/20"
                    >
                      {lang === "es"
                        ? "ACCEDER AL PROTOCOLO ↓"
                        : "ACCESS PROTOCOL ↓"}
                    </a>
                  ) : res.energy_required > 0 ||
                    (currentPrice !== undefined && currentPrice > 0) ? (
                    /* 💰 FILTRO 2: EL PEAJE (Si detectamos costo real) */
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveResource({
                          ...res,
                          price: currentPrice,
                        });
                        setShowPaymentGateway(true);
                      }}
                      className="w-full py-4 bg-white/5 hover:bg-white hover:text-black text-white rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] transition-all border border-white/10"
                    >
                      {lang === "es" ? "ADQUIRIR ACCESO" : "BUY ACCESS"} ($
                      {currentPrice} USD)
                    </button>
                  ) : (
                    /* 🍃 FILTRO 3: PROTOCOLO LIBRE (Solo si es 0 absoluto) */
                    <a
                      href={res.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-4 bg-white text-black rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] flex items-center justify-center gap-2 hover:bg-blue-600 hover:text-white transition-all shadow-xl"
                    >
                      {lang === "es" ? "ACCEDER ↓" : "ACCESS ↓"}
                    </a>
                  )}

                  {/* 🛡️ BOTÓN DE PURGA INDIVIDUAL */}
                  {(isAdmin || user?.id === community?.owner_id) && (
                    <button
                      onClick={() => handlePurgeResource(res.id)}
                      className="w-full mt-3 py-2 bg-transparent border border-red-500/20 text-red-500/40 rounded-xl text-[8px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white hover:border-transparent transition-all duration-300"
                    >
                      {lang === "es"
                        ? "PURGAR SUMINISTRO 💀"
                        : "PURGE SUPPLY 💀"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
