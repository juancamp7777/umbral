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
    <section className="animate-in fade-in duration-500 space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold text-white">{tL(lang, "Clases", "Classes")}</h2>
          <p className="mt-1 text-sm text-gray-400">
            {tL(lang, "Clases en vivo, grabaciones y eventos de la comunidad.", "Live classes, recordings and community events.")}
          </p>
        </div>
        {isOwnerOrAdmin && !isEventModalOpen && (
          <button
            onClick={() => {
              setIsEventModalOpen(true);
              if (!eventLink) setEventLink(LIVE_LINK);
            }}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            + {tL(lang, "Programar clase", "Schedule a class")}
          </button>
        )}
      </header>

      {/* --- CONSOLA DE LANZAMIENTO (ADMIN/OWNER) --- */}
      {isOwnerOrAdmin && isEventModalOpen && (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
          <div>
            {(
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
                  {tL(lang, "Para cobrar la entrada, publica la clase y luego usa “Editar nombre y precio” en su tarjeta.", "To charge for tickets, publish the class and then use “Edit name and price” on its card.")}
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
      {(!events || events.length === 0) && (
        <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center">
          <p className="text-4xl">📅</p>
          <p className="mt-3 font-display text-lg font-bold text-white">{tL(lang, "No hay clases programadas", "No classes scheduled")}</p>
          <p className="mt-1 text-sm text-gray-500">
            {isOwnerOrAdmin
              ? tL(lang, "Programa la primera: en la sala en vivo de Umbral o con un enlace externo.", "Schedule the first one: in the Umbral live room or with an external link.")
              : tL(lang, "Cuando el creador programe una clase, aparecerá aquí.", "When the creator schedules a class, it will show up here.")}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(events || []).map((event: any) => {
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
            <div key={event.id} className="smoke-card flex flex-col rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 transition hover:border-white/20">
              <div className="flex h-full flex-col">
                <div className="mb-4 flex items-start gap-4">
                  <div
                    className={`smoke-tile ${isForbidden ? "smoke-tile--locked" : ""} h-[64px] w-[64px] shrink-0 rounded-2xl text-[28px]`}
                    aria-hidden
                  >
                    <span className="smoke-blob smoke-blob--a" />
                    <span className="smoke-blob smoke-blob--b" />
                    <span className="smoke-blob smoke-blob--c" />
                    <span className="smoke-swirl" />
                    <span className="smoke-icon">{isForbidden ? "🔒" : icon}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-medium text-gray-400">
                      📅 {when.toLocaleString(lang === "en" ? "en-US" : "es-CO", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                    <h4 className="mt-1 font-display text-lg font-bold leading-snug text-white break-words">{event.title}</h4>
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
                    <div className="mt-2 flex flex-wrap gap-2 text-[12px]">
                      {price > 0 ? (
                        <span className="rounded-full bg-white/5 px-2.5 py-1 font-medium text-white">{tL(lang, "Entrada", "Ticket")} US${price}</span>
                      ) : Number(event.energy_required || 0) > 0 ? null : (
                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-400">{tL(lang, "Gratis", "Free")}</span>
                      )}
                      {Number(event.energy_required || 0) > 0 && (
                        <span className="rounded-full bg-amber-500/10 px-2.5 py-1 font-medium text-amber-300">
                          {tL(lang, "Desde", "From")} ⚡{Number(event.energy_required).toLocaleString(lang === "en" ? "en-US" : "es-CO")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {(isForbidden || event.description) && (
                  <p className="mb-5 whitespace-pre-wrap text-[14px] leading-relaxed text-gray-400">
                    {isForbidden
                      ? tL(lang, "Te faltan {n} ⚡ de energía para ver esta clase.", "You need {n} more ⚡ energy to see this class.").replace(
                          "{n}",
                          String(Math.max(0, Number(event.energy_required || 0) - Number(userEnergy || 0))),
                        )
                      : event.description}
                  </p>
                )}
                {isOwnerOrAdmin && ResourcePriceConsole && (
                  <div className="mb-4">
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

                <div className="mt-auto space-y-3">
                  {canEnter && !isForbidden ? (
                    <>
                      {kind === "live" && (
                        <button
                          onClick={() => setLiveEvent(event)}
                          className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-black transition hover:bg-emerald-400"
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
                            className="w-full rounded-xl bg-white py-3 text-sm font-semibold text-black transition hover:bg-gray-200 disabled:opacity-60"
                          >
                            {loadingLink === event.id ? tL(lang, "Cargando…", "Loading…") : tL(lang, "Ver el video", "Watch the video")}
                          </button>
                        ))}
                      {kind === "external" && (
                        <button
                          onClick={() => openExternal(event)}
                          disabled={loadingLink === event.id}
                          className="w-full rounded-xl bg-white py-3 text-sm font-semibold text-black transition hover:bg-gray-200 disabled:opacity-60"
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
                        className="w-full rounded-xl bg-white py-3 text-sm font-semibold text-black transition hover:bg-gray-200"
                      >
                        {tL(lang, "Comprar entrada · US${p}", "Buy ticket · US${p}").replace("{p}", String(event.price))}
                      </button>
                    )
                  )}

                  {isOwnerOrAdmin && (
                    <button
                      onClick={() => handlePurgeResource(event.id)}
                      className="w-full text-center text-[13px] text-red-400/70 transition hover:text-red-400"
                    >
                      {tL(lang, "Eliminar clase", "Delete class")}
                    </button>
                  )}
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
