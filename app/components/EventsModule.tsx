"use client";
import { tL } from "@/lib/languages";
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import BunkerPlayer from "./BunkerPlayer";
import BunkerComm from "./BunkerComm";
import { toast } from "sonner";
import { authJsonHeaders } from "@/lib/auth-fetch";

// Tipos de "enlace" de un evento:
//  - "umbral-live"               → clase en la sala en vivo de Umbral (con traducción con IA)
//  - "umbral-recording:<id>"     → repetición grabada en la sala (con subtítulos en cada idioma)
//  - https://…supabase.co/…      → video subido antes (formato viejo)
//  - https://… (Meet, Zoom…)     → transmisión externa
const LIVE_LINK = "umbral-live";
const REC_PREFIX = "umbral-recording:";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type EventKind = "live" | "recording" | "video" | "external" | "none";

/** Tipo de evento sin necesitar el enlace real (la base de datos lo calcula en link_kind). */
function kindOf(ev: any): EventKind {
  const k = String(ev?.link_kind || "");
  if (k === "live" || k === "recording" || k === "video" || k === "external" || k === "none") return k;
  return eventKind(ev?.meeting_link);
}

function recordingIdOf(ev: any): string | null {
  if (ev?.recording_id && UUID_RE.test(ev.recording_id)) return ev.recording_id;
  const l = String(ev?.meeting_link || "");
  return l.startsWith(REC_PREFIX) && UUID_RE.test(l.slice(REC_PREFIX.length)) ? l.slice(REC_PREFIX.length) : null;
}

/** Pide al servidor el enlace de un evento externo o un video (revisa acceso antes de darlo). */
async function fetchEventLink(eventId: string): Promise<{ url?: string; status: number }> {
  try {
    const res = await fetch("/api/events/link", {
      method: "POST",
      headers: await authJsonHeaders(),
      body: JSON.stringify({ eventId }),
    });
    const data = await res.json().catch(() => ({}));
    return { url: typeof data?.url === "string" ? data.url : undefined, status: res.status };
  } catch {
    return { status: 0 };
  }
}

function eventKind(link: string | null | undefined): EventKind {
  const l = String(link || "").trim();
  if (!l) return "none";
  if (l === LIVE_LINK) return "live";
  if (l.startsWith(REC_PREFIX) && UUID_RE.test(l.slice(REC_PREFIX.length))) return "recording";
  if (/^https:\/\/[^/]+\.supabase\.co\//i.test(l)) return "video";
  if (/^https?:\/\//i.test(l)) return "external";
  return "none"; // nunca se abre un enlace raro (javascript:, data:…)
}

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
  const [liveEvent, setLiveEvent] = useState<any | null>(null);
  const [videoUrls, setVideoUrls] = useState<Record<string, string>>({});
  const [loadingLink, setLoadingLink] = useState<string | null>(null);

  const linkError = (status: number) => {
    if (status === 401) toast.error(tL(lang, "Inicia sesión para abrir este evento.", "Sign in to open this event."));
    else if (status === 403) toast.error(tL(lang, "Todavía no tienes acceso a este evento.", "You don't have access to this event yet."));
    else toast.error(tL(lang, "No se pudo abrir el evento. Inténtalo de nuevo.", "The event couldn't be opened. Try again."));
  };

  const openExternal = async (ev: any) => {
    const win = window.open("about:blank", "_blank");
    setLoadingLink(ev.id);
    const { url, status } = await fetchEventLink(ev.id);
    setLoadingLink(null);
    if (url) {
      if (win) {
        win.opener = null;
        win.location.href = url;
      } else window.location.href = url;
    } else {
      win?.close();
      linkError(status);
    }
  };

  const loadVideo = async (ev: any) => {
    setLoadingLink(ev.id);
    const { url, status } = await fetchEventLink(ev.id);
    setLoadingLink(null);
    if (url) setVideoUrls((prev) => ({ ...prev, [ev.id]: url }));
    else linkError(status);
  };
  const [mounted, setMounted] = useState(false);
  const isOwnerOrAdmin = isAdmin || user?.id === community?.owner_id;
  const where = eventLink === LIVE_LINK ? "live" : "external";

  useEffect(() => setMounted(true), []);

  // Enlace de invitación a una clase en vivo: /slug?tab=eventos&live=<id del evento>
  useEffect(() => {
    if (!events?.length || liveEvent) return;
    try {
      const id = new URLSearchParams(window.location.search).get("live");
      const ev = id && events.find((e: any) => e.id === id && kindOf(e) === "live");
      if (ev) setLiveEvent(ev);
    } catch {
      /* nada */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  const inviteFor = (ev: any) =>
    typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}?tab=eventos&live=${ev.id}` : undefined;

  return (
    <section className="animate-in fade-in slide-in-from-bottom-8 duration-1000 space-y-16">
      {/* --- CABECERA --- */}
      <header className="text-center mb-16 relative">
        <div className="absolute inset-x-0 -top-20 h-40 bg-purple-600/5 blur-[100px] rounded-full -z-10 animate-pulse" />
        <h3 className="relative z-10 text-[12px] font-black uppercase tracking-[0.9em] text-purple-500 mb-2 italic">
          {tL(lang, "CONVERGENCIAS PROGRAMADAS", "SCHEDULED CONVERGENCES")}
        </h3>
      </header>

      {/* --- CONSOLA DE LANZAMIENTO (ADMIN/OWNER) --- */}
      {isOwnerOrAdmin && (
        <div className="mb-16 p-[1px] bg-gradient-to-r from-purple-900/20 via-purple-500/20 to-purple-900/20 rounded-[40px]">
          <div className="bg-[#0a0a0a] p-6 md:p-10 rounded-[39px] border border-white/5 shadow-2xl relative overflow-hidden group">
            {!isEventModalOpen ? (
              <button
                onClick={() => {
                  setIsEventModalOpen(true);
                  if (!eventLink) setEventLink(LIVE_LINK);
                }}
                className="w-full py-8 border-2 border-dashed border-purple-500/20 rounded-3xl text-[11px] font-black text-purple-400 uppercase tracking-[0.5em] hover:bg-purple-600/10 transition-all italic shadow-inner"
              >
                ➕ {tL(lang, "PROGRAMAR UNA CLASE O EVENTO", "SCHEDULE A CLASS OR EVENT")}
              </button>
            ) : (
              <form onSubmit={handleCreateEvent} className="space-y-6 animate-in zoom-in duration-300">
                {/* Dónde será */}
                <div className="space-y-2">
                  <span className="text-[11px] font-semibold text-white/60 ml-1">{tL(lang, "¿Dónde será?", "Where will it happen?")}</span>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setEventLink(LIVE_LINK)}
                      className={`rounded-2xl p-4 text-left transition-all ${where === "live" ? "bg-purple-600/20 ring-2 ring-purple-500" : "bg-black ring-1 ring-white/10 hover:ring-white/25"}`}
                    >
                      <span className="block text-[14px] font-semibold text-white">📡 {tL(lang, "Sala en vivo de Umbral", "Umbral live room")}</span>
                      <span className="mt-1 block text-[12px] leading-snug text-white/50">
                        {tL(lang, "Video, subtítulos y voz traducidos con IA, chat, encuestas y grabación con subtítulos.", "Video, AI-translated captions and voice, chat, polls and recording with captions.")}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEventLink(eventLink === LIVE_LINK ? "" : eventLink)}
                      className={`rounded-2xl p-4 text-left transition-all ${where === "external" ? "bg-purple-600/20 ring-2 ring-purple-500" : "bg-black ring-1 ring-white/10 hover:ring-white/25"}`}
                    >
                      <span className="block text-[14px] font-semibold text-white">🔗 {tL(lang, "Enlace externo", "External link")}</span>
                      <span className="mt-1 block text-[12px] leading-snug text-white/50">{tL(lang, "Meet, Zoom, YouTube u otro.", "Meet, Zoom, YouTube or other.")}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[11px] font-semibold text-white/60 ml-1">{tL(lang, "Título", "Title")}</label>
                    <input
                      className="bg-black border border-white/10 p-4 rounded-2xl text-sm w-full text-white outline-none focus:border-purple-600 transition-all"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-semibold text-white/60 ml-1">{tL(lang, "Fecha y hora (tu hora local)", "Date and time (your local time)")}</label>
                    <input
                      type="datetime-local"
                      className="bg-black border border-white/10 p-4 rounded-2xl text-sm w-full text-gray-300 outline-none focus:border-purple-600 transition-all [color-scheme:dark]"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      required
                    />
                  </div>
                  {where === "external" && (
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-white/60 ml-1">{tL(lang, "Enlace (https://…)", "Link (https://…)")}</label>
                      <input
                        type="url"
                        placeholder="https://"
                        pattern="https?://.+"
                        className="bg-black border border-white/10 p-4 rounded-2xl text-sm w-full text-white outline-none focus:border-purple-600 transition-all"
                        value={eventLink}
                        onChange={(e) => setEventLink(e.target.value)}
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="text-[11px] font-semibold text-white/60 ml-1">{tL(lang, "Energía mínima para ver (⚡, opcional)", "Minimum energy to view (⚡, optional)")}</label>
                    <input
                      type="number"
                      min={0}
                      className="bg-black border border-white/10 p-4 rounded-2xl text-sm w-full text-white outline-none focus:border-purple-600 transition-all"
                      value={eventEnergy}
                      onChange={(e) => setEventEnergy(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-semibold text-white/60 ml-1">{tL(lang, "Descripción", "Description")}</label>
                  <textarea
                    className="w-full bg-black border border-white/10 p-4 rounded-2xl text-sm text-white outline-none focus:border-purple-600 resize-none"
                    rows={3}
                    value={eventDesc}
                    onChange={(e) => setEventDesc(e.target.value)}
                  />
                </div>
                <p className="text-[12px] leading-relaxed text-white/40">
                  {tL(lang, "Para cobrar la entrada, publica el evento y luego ponle precio con la consola de precio de la tarjeta.", "To charge for tickets, publish the event and then set a price with the card's price console.")}
                </p>
                <div className="flex gap-4 pt-2">
                  <button
                    type="submit"
                    disabled={isCreatingEvent}
                    className="flex-1 bg-emerald-500 text-black py-4 rounded-2xl font-semibold text-[14px] hover:bg-emerald-400 transition-all disabled:opacity-60"
                  >
                    {isCreatingEvent ? tL(lang, "Publicando…", "Publishing…") : tL(lang, "Publicar", "Publish")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEventModalOpen(false)}
                    className="px-8 border border-white/10 rounded-2xl text-[14px] text-gray-400 hover:text-white transition-all"
                  >
                    {tL(lang, "Cancelar", "Cancel")}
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
          const kind = kindOf(event);
          const isBoughtWithEnergy = unlockedResources?.includes(event.id);
          const alreadyOwned = userOwnedProducts?.includes(event.id);
          const price = Number(event.price || 0);

          const isForbidden = event.energy_required > userEnergy && !isOwnerOrAdmin && !isBoughtWithEnergy && !alreadyOwned;
          // Las clases en vivo pagas solo se abren con la compra (el servidor lo vuelve a revisar).
          const canEnter =
            price === 0 || alreadyOwned || isOwnerOrAdmin || (kind !== "live" && kind !== "recording" && isBoughtWithEnergy);
          const when = new Date(event.event_date || event.created_at);
          const startsIn = when.getTime() - Date.now();
          const icon = isForbidden ? "🚫" : kind === "recording" || kind === "video" ? "🎬" : kind === "live" ? "🔴" : "📡";

          return (
            <div
              key={event.id}
              className={`group relative p-[1px] rounded-[40px] transition-all duration-700 ${isForbidden ? "bg-red-900/10 opacity-40 grayscale" : "bg-white/10 hover:bg-purple-600/20 shadow-2xl"}`}
            >
              <div className="bg-[#080808] p-6 md:p-10 rounded-[39px] h-full relative overflow-hidden flex flex-col justify-between border border-white/5">
                {!isForbidden && (kind === "recording" || kind === "video") && (
                  <div
                    style={{ position: "absolute", inset: 0, background: "radial-gradient(circle, rgba(168,85,247,0.1) 0%, transparent 70%)", zIndex: 0 }}
                  />
                )}

                <div className="flex items-center gap-6 mb-6 relative z-10">
                  <div
                    className={`w-16 h-16 shrink-0 rounded-[22px] flex items-center justify-center text-3xl shadow-2xl transition-all ${isForbidden ? "bg-red-950/20 text-red-500" : "bg-purple-900/40 text-purple-400 border border-purple-500/40"}`}
                  >
                    <span className="relative z-10">{icon}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className={`text-base font-black uppercase tracking-widest italic break-words ${isForbidden ? "text-gray-600" : "text-white"}`}>
                      {isForbidden ? "LOCKED" : event.title}
                    </h4>
                    {kind === "live" && !isForbidden && (
                      <p className="mt-1 text-[12px] font-semibold text-emerald-300">
                        {startsIn > 15 * 60 * 1000
                          ? tL(lang, "Clase en vivo en Umbral", "Live class on Umbral")
                          : tL(lang, "La sala ya está abierta", "The room is open now")}
                      </p>
                    )}
                    {kind === "recording" && !isForbidden && (
                      <p className="mt-1 text-[12px] font-semibold text-purple-300">{tL(lang, "Grabación con subtítulos en tu idioma", "Recording with captions in your language")}</p>
                    )}
                    <div className="mt-2 flex items-center gap-3">
                      <div className="h-1 flex-1 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-1000 ${isForbidden ? "bg-red-600" : "bg-purple-600"}`}
                          style={{ width: `${Math.min(100, (userEnergy / (event.energy_required || 1)) * 100)}%` }}
                        />
                      </div>
                      <span className="text-[7px] font-black text-white/40">{event.energy_required}⚡</span>
                    </div>
                  </div>
                </div>

                <p className="text-[12px] text-gray-500 mb-6 relative z-10 whitespace-pre-wrap">
                  {isForbidden
                    ? tL(lang, "Eleva tu energía o adquiere acceso para ver este evento.", "Raise your energy or get access to see this event.")
                    : event.description || ""}
                </p>
                {price > 0 && (
                  <div className="mb-6 flex items-center gap-2 bg-black/60 border border-purple-500/30 px-3 py-1.5 rounded-full backdrop-blur-md w-fit">
                    <span className="text-[10px] font-semibold text-purple-300">{tL(lang, "Entrada", "Ticket")}</span>
                    <span className="text-[12px] font-black italic text-white">${price}</span>
                  </div>
                )}
                {isOwnerOrAdmin && ResourcePriceConsole && (
                  <div className="mt-2 mb-6 relative z-20">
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

                <div className="relative z-10 space-y-3">
                  {canEnter && !isForbidden ? (
                    <>
                      {kind === "live" && (
                        <button
                          onClick={() => setLiveEvent(event)}
                          className="w-full py-4 bg-emerald-500 text-black rounded-2xl text-[14px] font-semibold hover:bg-emerald-400 transition-all shadow-[0_18px_40px_-18px_rgb(var(--accent-500))]"
                        >
                          {isOwnerOrAdmin ? tL(lang, "Abrir la clase en vivo", "Open the live class") : tL(lang, "Entrar a la clase en vivo", "Join the live class")}
                        </button>
                      )}
                      {kind === "recording" && recordingIdOf(event) && (
                        <BunkerPlayer recordingId={recordingIdOf(event)!} lang={lang} title={event.title} />
                      )}
                      {kind === "video" &&
                        (videoUrls[event.id] ? (
                          <BunkerPlayer videoUrl={videoUrls[event.id]} lang={lang} title={event.title} />
                        ) : (
                          <button
                            onClick={() => loadVideo(event)}
                            disabled={loadingLink === event.id}
                            className="w-full py-4 bg-white text-black rounded-2xl text-[13px] font-semibold hover:bg-emerald-500 hover:text-white transition-all disabled:opacity-60"
                          >
                            {loadingLink === event.id ? tL(lang, "Cargando…", "Loading…") : tL(lang, "Ver el video", "Watch the video")}
                          </button>
                        ))}
                      {kind === "external" && (
                        <button
                          onClick={() => openExternal(event)}
                          disabled={loadingLink === event.id}
                          className="w-full py-4 bg-white text-black rounded-2xl text-[13px] font-semibold hover:bg-emerald-500 hover:text-white transition-all disabled:opacity-60"
                        >
                          {tL(lang, "Abrir transmisión externa", "Open external stream")}
                        </button>
                      )}
                      {kind === "none" && (
                        <p className="text-center text-[12px] text-white/35">{tL(lang, "El enlace se publicará pronto.", "The link will be posted soon.")}</p>
                      )}
                    </>
                  ) : (
                    !isForbidden && (
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          setActiveResource({ ...event, price: event.price });
                          setShowPaymentGateway(true);
                        }}
                        className="w-full py-4 bg-white/5 hover:bg-white hover:text-black text-white rounded-2xl text-[13px] font-semibold transition-all border border-white/10"
                      >
                        {`${tL(lang, "Comprar entrada", "Buy ticket")} ($${event.price} USD)`}
                      </button>
                    )
                  )}

                  {isOwnerOrAdmin && (
                    <button
                      onClick={() => handlePurgeResource(event.id)}
                      className="w-full mt-3 py-2 bg-transparent border border-red-500/20 text-red-500/40 rounded-xl text-[8px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white hover:border-transparent transition-all duration-300"
                    >
                      {tL(lang, "PURGAR SUMINISTRO 💀", "PURGE SUPPLY 💀")}
                    </button>
                  )}
                  <p className="text-center text-[11px] text-gray-500">
                    {when.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sala en vivo de una clase programada: pantalla completa, encima de todo */}
      {mounted && liveEvent &&
        createPortal(
          <BunkerComm
            roomName={liveEvent.id}
            lang={lang}
            autoImmersive
            inviteUrl={inviteFor(liveEvent)}
            onExit={() => setLiveEvent(null)}
          />,
          document.body,
        )}
    </section>
  );
}
