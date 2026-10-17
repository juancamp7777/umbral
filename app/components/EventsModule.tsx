"use client";
import React from "react";
import BunkerPlayer from "./BunkerPlayer"; // Asegúrate de que la ruta sea correcta

export default function EventsModule({
  lang,
  isAdmin,
  user,
  community,
  events,
  stats,
  spentEnergy,
  hasAccess,
  isEventModalOpen,
  setIsEventModalOpen,
  handleCreateEvent,
  isCreatingEvent,
  eventTitle,
  setEventTitle,
  eventDate,
  setEventDate,
  eventLink,
  setEventLink,
  eventEnergy,
  setEventEnergy,
  eventDesc,
  setEventDesc,
  // ⚡ Cables de Conexión Recibidos del Padre
  setActiveResource,
  setShowPaymentGateway,
  userOwnedProducts,
  userEnergy,
  unlockedResources,
  ResourcePriceConsole, // 🛰️ Recibimos la consola como Prop
  handlePurgeResource, // 👈 ¡QUE NO FALTE AQUÍ!
  supabase,
}: any) {
  return (
    <section className="animate-in fade-in slide-in-from-bottom-8 duration-1000 space-y-16">
      {/* --- CABECERA --- */}
      <header className="text-center mb-16 relative">
        <div className="absolute inset-x-0 -top-20 h-40 bg-purple-600/5 blur-[100px] rounded-full -z-10 animate-pulse" />
        <h3 className="relative z-10 text-[12px] font-black uppercase tracking-[0.9em] text-purple-500 mb-2 italic">
          {lang === "es"
            ? "CONVERGENCIAS PROGRAMADAS"
            : "SCHEDULED CONVERGENCES"}
        </h3>
      </header>

      {/* --- CONSOLA DE LANZAMIENTO (ADMIN/OWNER) --- */}
      {(isAdmin || user?.id === community?.owner_id) && (
        <div className="mb-16 p-[1px] bg-gradient-to-r from-purple-900/20 via-purple-500/20 to-purple-900/20 rounded-[40px]">
          <div className="bg-[#0a0a0a] p-10 rounded-[39px] border border-white/5 shadow-2xl relative overflow-hidden group">
            {!isEventModalOpen ? (
              <button
                onClick={() => setIsEventModalOpen(true)}
                className="w-full py-8 border-2 border-dashed border-purple-500/20 rounded-3xl text-[11px] font-black text-purple-400 uppercase tracking-[0.5em] hover:bg-purple-600/10 transition-all italic shadow-inner"
              >
                ➕{" "}
                {lang === "es"
                  ? "ABRIR PORTAL DE CONVERGENCIA"
                  : "OPEN CONVERGENCE PORTAL"}
              </button>
            ) : (
              <form
                onSubmit={handleCreateEvent}
                className="space-y-8 animate-in zoom-in duration-300"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[8px] font-black text-purple-500 uppercase tracking-widest ml-2">
                      Título de la Sesión
                    </label>
                    <input
                      className="bg-black border border-white/10 p-5 rounded-2xl text-xs w-full text-white outline-none focus:border-purple-600 transition-all italic"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black text-purple-500 uppercase tracking-widest ml-2">
                      Fecha y Hora Orbital
                    </label>
                    <input
                      type="datetime-local"
                      className="bg-black border border-white/10 p-5 rounded-2xl text-xs w-full text-gray-400 outline-none focus:border-purple-600 transition-all"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black text-purple-500 uppercase tracking-widest ml-2">
                      Link (Meet o Replay Búnker)
                    </label>
                    <input
                      className="bg-black border border-white/10 p-5 rounded-2xl text-xs w-full text-white outline-none focus:border-purple-600 transition-all"
                      value={eventLink}
                      onChange={(e) => setEventLink(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[8px] font-black text-purple-500 uppercase tracking-widest ml-2">
                      Peaje de Energía (⚡)
                    </label>
                    <input
                      type="number"
                      className="bg-black border border-white/10 p-5 rounded-2xl text-xs w-full text-white outline-none focus:border-purple-600 transition-all font-black"
                      value={eventEnergy}
                      onChange={(e) => setEventEnergy(Number(e.target.value))}
                    />
                  </div>
                </div>
                <textarea
                  className="w-full bg-black border border-white/10 p-5 rounded-2xl text-xs text-white outline-none focus:border-purple-600 italic resize-none"
                  rows={3}
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                />
                <div className="flex gap-4 pt-6">
                  <button
                    type="submit"
                    disabled={isCreatingEvent}
                    className="flex-1 bg-purple-600 text-white py-5 rounded-2xl font-black text-[11px] uppercase tracking-[0.3em] hover:bg-white hover:text-black transition-all"
                  >
                    {" "}
                    LANZAR CONVERGENCIA{" "}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEventModalOpen(false)}
                    className="px-10 border border-white/10 rounded-2xl text-[10px] font-black text-gray-500 uppercase hover:text-white transition-all"
                  >
                    {" "}
                    ABORTAR{" "}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* --- LISTA DE EVENTOS --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {events.map((event: any) => {
          const isBunkerVideo = event.meeting_link?.includes("supabase.co");
          const isBoughtWithEnergy = unlockedResources?.includes(event.id);
          const alreadyOwned = userOwnedProducts?.includes(event.id);
          const isOwnerOrAdmin = isAdmin || user?.id === community?.owner_id;

          const isForbidden =
            event.energy_required > userEnergy &&
            !isOwnerOrAdmin &&
            !isBoughtWithEnergy &&
            !alreadyOwned;

          return (
            <div
              key={event.id}
              className={`group relative p-[1px] rounded-[40px] transition-all duration-700 ${isForbidden ? "bg-red-900/10 opacity-40 grayscale" : "bg-white/10 hover:bg-purple-600/20 hover:scale-[1.02] shadow-2xl"}`}
            >
              <div className="bg-[#080808] p-10 rounded-[39px] h-full relative overflow-hidden flex flex-col justify-between border border-white/5">
                {/* Visuals Alpha */}
                {!isForbidden && isBunkerVideo && (
                  <div
                    className="bruma-ultratumba-purple"
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "radial-gradient(circle, rgba(168,85,247,0.1) 0%, transparent 70%)",
                      zIndex: 0,
                    }}
                  />
                )}

                <div className="flex items-center gap-6 mb-8 relative z-10">
                  <div
                    className={`w-20 h-20 rounded-[25px] flex items-center justify-center text-4xl shadow-2xl transition-all ${isForbidden ? "bg-red-950/20 text-red-500" : "bg-purple-900/40 text-purple-400 border border-purple-500/40"}`}
                  >
                    <span className="relative z-10">
                      {isForbidden ? "🚫" : isBunkerVideo ? "🎬" : "📡"}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h4
                      className={`text-base font-black uppercase tracking-widest italic ${isForbidden ? "text-gray-600" : "text-white"}`}
                    >
                      {isForbidden ? "LOCKED" : event.title}
                    </h4>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1 flex-1 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-1000 ${isForbidden ? "bg-red-600" : "bg-purple-600"}`}
                          style={{
                            width: `${Math.min(100, (userEnergy / (event.energy_required || 1)) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="text-[7px] font-black text-white/40">
                        {event.energy_required}⚡
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-[10px] text-gray-500 italic mb-6 relative z-10">
                  {isForbidden
                    ? "Eleva tu energía o adquiere acceso para sincronizar este nodo."
                    : event.description || "Transmisión estratégica."}
                </p>
                {/* 💰 INYECCIÓN DE VALOR COMERCIAL (Pégalo aquí) */}
                <div className="mb-6 flex items-center gap-2 bg-black/60 border border-purple-500/30 px-3 py-1.5 rounded-full backdrop-blur-md w-fit">
                  <span className="text-[6px] font-black text-purple-400/80 uppercase tracking-[0.2em] italic">
                    {lang === "es" ? "VALOR$" : "VALUE$"}
                  </span>
                  <div className="flex items-center">
                    <span className="text-[10px] font-black text-purple-500 mr-0.5">
                      $
                    </span>
                    <span className="text-[12px] font-black italic text-white">
                      {event.price || 0}
                    </span>
                  </div>
                </div>
                {/* 🚀 TERMINAL DE RECALIBRACIÓN (INYECCIÓN DE PROP) */}
                {isOwnerOrAdmin && ResourcePriceConsole && (
                  <div className="mt-4 mb-6 relative z-20">
                    <ResourcePriceConsole
                      res={event}
                      isAdmin={isAdmin}
                      user={user}
                      community={community}
                      supabase={supabase}
                      lang={lang}
                      onUpdate={() => window.location.reload()}
                    />
                  </div>
                )}

                {/* --- 🚀 INYECCIÓN DE LÓGICA DINÁMICA ALPHA --- */}
                <div className="relative z-10 space-y-3">
                  {/* 🛡️ EVALUACIÓN DE ACCESO TOTAL (0 FRICCIÓN) */}
                  {Number(event.price || 0) === 0 ||
                  alreadyOwned ||
                  isOwnerOrAdmin ||
                  isBoughtWithEnergy ? (
                    <>
                      {isBunkerVideo ? (
                        /* 📽️ PROYECCIÓN BABEL: El video se traduce solo */
                        <BunkerPlayer
                          videoUrl={event.meeting_link}
                          roomId={event.community_id || community.id}
                          lang={lang}
                        />
                      ) : (
                        /* 📡 SEÑAL EXTERNA: Meet, Zoom, etc. */
                        <button
                          onClick={() =>
                            window.open(event.meeting_link, "_blank")
                          }
                          className="w-full py-4 bg-white text-black rounded-2xl text-[9px] font-[1000] uppercase tracking-[0.3em] hover:bg-emerald-500 hover:text-white transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                        >
                          {lang === "es"
                            ? "ACCEDER A TRANSMISIÓN EXTERNA ↓"
                            : "ACCESS EXTERNAL FEED ↓"}
                        </button>
                      )}
                    </>
                  ) : (
                    /* 💰 EVALUACIÓN COMERCIAL (PRECIO DINÁMICO DESDE SUPABASE) */
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        setActiveResource({
                          ...event,
                          // 🎯 El precio es la verdad absoluta de la DB
                          price: event.price,
                        });
                        setShowPaymentGateway(true);
                      }}
                      className="w-full py-4 bg-white/5 hover:bg-white hover:text-black text-white rounded-2xl text-[9px] font-black uppercase tracking-[0.3em] transition-all border border-white/10"
                    >
                      {lang === "es"
                        ? `ADQUIRIR ACCESO ($${event.price} USD)`
                        : `BUY ACCESS ($${event.price} USD)`}
                    </button>
                  )}

                  {/* 🛡️ BOTÓN DE PURGA ATÓMICA (Solo para el Arquitecto) */}
                  {(isAdmin || user?.id === community?.owner_id) && (
                    <button
                      onClick={() => handlePurgeResource(event.id)} // Usamos event.id aquí
                      className="w-full mt-3 py-2 bg-transparent border border-red-500/20 text-red-500/40 rounded-xl text-[8px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white hover:border-transparent transition-all duration-300"
                    >
                      {lang === "es"
                        ? "PURGAR SUMINISTRO 💀"
                        : "PURGE SUPPLY 💀"}
                    </button>
                  )}
                  <p className="text-center text-[7px] text-gray-600 font-bold uppercase tracking-widest italic">
                    {new Date(
                      event.event_date || event.created_at,
                    ).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
