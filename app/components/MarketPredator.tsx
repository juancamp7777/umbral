"use client";
import { tL } from "@/lib/languages";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { toast, Toaster } from "sonner";
import { Search, ExternalLink, Copy, Trash2, Zap } from "lucide-react";
import LeadsMap, { type MapPoint } from "./LeadsMap";
import { COUNTRY_CENTROIDS } from "@/lib/radar";
import { useOnlineNodes } from "@/lib/online-nodes";

// Coordenadas por nombre de país, para leads viejos que guardaron el país pero no el punto.
const CENTER_BY_NAME = new Map(Object.values(COUNTRY_CENTROIDS).map(([lat, lng, name]) => [name, [lat, lng] as [number, number]]));

// Estados de un cliente. "INFILTRATING" es el valor viejo de "contactado" (se mantiene por compatibilidad).
const CONTACTED = "INFILTRATING";

function ago(iso: string | null | undefined, lang: string): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (isNaN(t)) return "";
  const h = Math.max(0, Math.round((Date.now() - t) / 3600e3));
  if (h < 1) return tL(lang, "hace menos de 1 h", "less than 1 h ago");
  if (h < 24) return tL(lang, "hace {n} h", "{n} h ago").replace("{n}", String(h));
  const d = Math.round(h / 24);
  return tL(lang, "hace {n} d", "{n} d ago").replace("{n}", String(d));
}

export default function MarketPredator() {
  const { lang } = useLang();
  const { user } = useAuth();
  const [leads, setLeads] = useState<any[]>([]);
  const [scanning, setScanning] = useState(false);
  const [filter, setFilter] = useState<"new" | "contacted" | "won" | "all">("new");
  const [lastRun, setLastRun] = useState<any>(null);
  const onlineNodes = useOnlineNodes({ locate: true });

  const fetchLeads = async () => {
    if (!user?.id) return;
    const { data, error } = await supabase
      .from("tactical_leads")
      .select("*")
      .eq("owner_id", user.id)
      .neq("outreach_status", "PURGED")
      .not("published_at", "is", null)
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(300);
    if (!error) setLeads(data || []);
  };

  useEffect(() => {
    fetchLeads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const runRadar = async () => {
    setScanning(true);
    const toastId = toast.loading(tL(lang, "Buscando conversaciones recientes…", "Looking for recent conversations…"));
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        toast.error(tL(lang, "Inicia sesión para usar el radar.", "Sign in to use the radar."), { id: toastId });
        return;
      }
      const res = await fetch("/api/v1/radar/harvest", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setLastRun(data);
        if (data.captured > 0) {
          toast.success(
            tL(lang, "{n} clientes nuevos encontrados.", "{n} new prospects found.").replace("{n}", String(data.captured)),
            { id: toastId },
          );
        } else {
          toast.info(tL(lang, "Esta vez no apareció nadie nuevo que valga la pena.", "No worthwhile new prospects this time."), {
            id: toastId,
          });
        }
        fetchLeads();
      } else if (data.error === "RADAR_SIN_CONFIG") {
        toast.error(tL(lang, "Primero cuéntale al radar qué ofreces, abajo en la configuración.", "First tell the radar what you offer, in the settings below."), { id: toastId });
      } else if (data.error === "RATE_LIMIT") {
        toast.error(tL(lang, "Llegaste al máximo de búsquedas por hoy. El radar automático sigue trabajando.", "You reached today's search limit. The automatic radar keeps working."), { id: toastId });
      } else {
        toast.error(tL(lang, "El radar se interrumpió. Inténtalo de nuevo.", "The radar was interrupted. Try again."), { id: toastId });
      }
    } catch {
      toast.error(tL(lang, "No se pudo conectar. Inténtalo de nuevo.", "Couldn't connect. Try again."), { id: toastId });
    } finally {
      setScanning(false);
    }
  };

  const setStatus = async (lead: any, status: string) => {
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, outreach_status: status } : l)));
    const patch: any = { outreach_status: status };
    if (status === "REPLIED" || status === "JOINED") patch.outcome_at = new Date().toISOString();
    await supabase.from("tactical_leads").update(patch).eq("id", lead.id);
  };

  const handleContact = async (lead: any) => {
    const win = window.open("about:blank", "_blank");
    if (lead.bunker_brain_draft) {
      try {
        await navigator.clipboard.writeText(lead.bunker_brain_draft);
        toast.success(tL(lang, "Mensaje copiado. Pégalo y envíalo tú.", "Message copied. Paste it and send it yourself."));
      } catch {
        /* si no deja copiar, igual abrimos la publicación */
      }
    }
    if (lead.outreach_status === "PENDING") setStatus(lead, CONTACTED);
    if (win) {
      win.opener = null;
      win.location.href = lead.target_handle;
    }
  };

  const handleDiscard = async (lead: any) => {
    setLeads((prev) => prev.filter((l) => l.id !== lead.id));
    await supabase.from("tactical_leads").update({ outreach_status: "PURGED" }).eq("id", lead.id);
    toast.success(tL(lang, "Descartado. El radar evitará casos parecidos.", "Discarded. The radar will avoid similar ones."));
  };

  const counts = useMemo(
    () => ({
      new: leads.filter((l) => l.outreach_status === "PENDING").length,
      contacted: leads.filter((l) => l.outreach_status === CONTACTED).length,
      won: leads.filter((l) => l.outreach_status === "REPLIED" || l.outreach_status === "JOINED").length,
      all: leads.length,
    }),
    [leads],
  );

  const shown = leads.filter((l) =>
    filter === "all"
      ? true
      : filter === "new"
        ? l.outreach_status === "PENDING"
        : filter === "contacted"
          ? l.outreach_status === CONTACTED
          : l.outreach_status === "REPLIED" || l.outreach_status === "JOINED",
  );

  // 🗺️ El mapa pinta exactamente la lista que se ve (misma pestaña), agrupada por país.
  const mapPoints: MapPoint[] = [];
  for (const l of shown) {
    const center = l.latitude == null || l.longitude == null ? CENTER_BY_NAME.get(String(l.location_country || "")) : null;
    if ((l.latitude == null || l.longitude == null) && !center) continue;
    const lat = center ? center[0] : Number(l.latitude);
    const lng = center ? center[1] : Number(l.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const raw = Number(l.authority_score) || 0;
    const strong = (raw > 1 ? raw / 10 : raw) >= 0.8;
    const key = String(l.location_country || `${lat},${lng}`);
    const prev = mapPoints.find((p) => p.key === key);
    if (prev) {
      prev.count++;
      prev.strong = prev.strong || strong;
    } else {
      mapPoints.push({ key, lat, lng, count: 1, label: String(l.location_country || ""), strong });
    }
  }
  mapPoints.sort((a, b) => b.count - a.count);
  const onMap = mapPoints.reduce((n, p) => n + p.count, 0);
  const offMap = shown.length - onMap;

  const tabs: [typeof filter, string, string, number][] = [
    ["new", "Nuevos", "New", counts.new],
    ["contacted", "Contactados", "Contacted", counts.contacted],
    ["won", "Respondieron", "Replied", counts.won],
    ["all", "Todos", "All", counts.all],
  ];

  return (
    <div className="space-y-6">
      <Toaster theme="dark" richColors position="top-right" />

      <div className="flex flex-col gap-6 rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <div>
          <h2 className="flex items-center gap-3 font-display text-3xl font-bold text-white">
            <Search className={`h-7 w-7 ${scanning ? "animate-pulse text-blue-400" : "text-gray-500"}`} />
            MarketPredator
          </h2>
          <p className="mt-1 max-w-xl text-sm text-gray-400">
            {tL(
              lang,
              "Gente que en los últimos días está buscando lo que tú ofreces, sobre cualquier tema y en cualquier idioma. Tú decides a quién escribir.",
              "People who in recent days are looking for what you offer, on any topic and in any language. You decide whom to write to.",
            )}
          </p>
          {lastRun && (
            <p className="mt-3 text-[13px] text-gray-500">
              {tL(
                lang,
                "Última búsqueda: {s} resultados, {o} viejos o sin fecha, {p} no eran conversaciones, {d} repetidos, {c} clientes nuevos.",
                "Last search: {s} results, {o} old or undated, {p} weren't conversations, {d} duplicates, {c} new prospects.",
              )
                .replace("{s}", String(lastRun.scanned))
                .replace("{o}", String(lastRun.dropped_old))
                .replace("{p}", String(lastRun.dropped_not_post))
                .replace("{d}", String(lastRun.duplicates))
                .replace("{c}", String(lastRun.captured))}
              {lastRun.rejected > 0 &&
                " " + tL(lang, "La IA descartó {r} porque no encajaban con lo que ofreces.", "The AI discarded {r} that didn't fit your offer.").replace("{r}", String(lastRun.rejected))}
              {lastRun.errors > 0 &&
                " " + tL(lang, "Hubo {e} errores técnicos; avísame si se repite.", "There were {e} technical errors; tell me if it repeats.").replace("{e}", String(lastRun.errors))}
            </p>
          )}
        </div>
        <button
          onClick={runRadar}
          disabled={scanning}
          className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-wait disabled:opacity-60"
        >
          <Zap size={16} className={scanning ? "animate-pulse" : ""} />
          {scanning ? tL(lang, "Buscando…", "Searching…") : tL(lang, "Buscar ahora", "Search now")}
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist">
        {tabs.map(([k, es, en, n]) => (
          <button
            key={k}
            role="tab"
            aria-selected={filter === k}
            onClick={() => setFilter(k)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
              filter === k ? "bg-white text-black" : "text-gray-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            {tL(lang, es, en)} <span className="ml-1 tabular-nums opacity-60">{n}</span>
          </button>
        ))}
      </div>

      {shown.length > 0 && (
        <section className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-5 md:p-6" aria-labelledby="radar-map-title">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="radar-map-title" className="font-display text-lg font-bold text-white">
              {tL(lang, "Dónde están", "Where they are")}
            </h3>
            <p className="text-[13px] text-gray-400 tabular-nums">
              {tL(lang, "{n} en esta lista · {m} en el mapa", "{n} in this list · {m} on the map")
                .replace("{n}", String(shown.length))
                .replace("{m}", String(onMap))}
              <span className="ml-3 inline-flex items-center gap-1.5 text-gray-300">
                <span aria-hidden className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                {tL(lang, "{k} nodos conectados", "{k} nodes online").replace("{k}", String(Math.max(1, onlineNodes.length)))}
              </span>
            </p>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-[1fr_200px]">
            <LeadsMap
              points={mapPoints}
              nodes={onlineNodes}
              ariaLabel={tL(lang, "Mapa con el país de cada cliente de esta lista", "Map with the country of each prospect in this list")}
              className="h-[240px] md:h-[320px]"
            />
            <ul className="space-y-2 text-sm">
              {mapPoints.map((p) => (
                <li key={p.key} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="flex items-center gap-2 text-gray-200">
                    <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${p.strong ? "bg-emerald-400" : "bg-blue-400"}`} />
                    {p.label}
                  </span>
                  <span className="tabular-nums text-gray-400">{p.count}</span>
                </li>
              ))}
              {offMap > 0 && (
                <li className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-2 text-gray-500">
                  <span>{tL(lang, "Sin país conocido", "Unknown country")}</span>
                  <span className="tabular-nums">{offMap}</span>
                </li>
              )}
            </ul>
          </div>
          <p className="mt-3 text-[12px] text-gray-500">
            {tL(
              lang,
              "Verde: encaje alto. Blanco: nodos conectados ahora. Solo ubicamos a quien dice dónde está o publica desde un enlace de su país; al resto no lo adivinamos.",
              "Green: high fit. White: nodes online now. We only place people who say where they are or post from a country link; we don't guess the rest.",
            )}
          </p>
        </section>
      )}

      {shown.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center">
          <p className="font-display text-lg font-bold text-white">
            {filter === "new" ? tL(lang, "No hay clientes nuevos por ahora", "No new prospects right now") : tL(lang, "Nada aquí todavía", "Nothing here yet")}
          </p>
          <p className="mt-1 text-sm text-gray-500">
            {tL(lang, "Presiona “Buscar ahora” o espera la búsqueda automática de cada día.", "Press “Search now” or wait for the daily automatic search.")}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {shown.map((lead) => {
            const when = lead.published_at || null;
            const ageDays = when ? (Date.now() - Date.parse(when)) / 864e5 : null;
            const stale = ageDays !== null && ageDays > 7;
            const score = Math.round((Number(lead.authority_score) || 0) * (Number(lead.authority_score) > 1 ? 10 : 100));
            return (
              <article key={lead.id} className="rounded-3xl border border-white/10 bg-[#0b0b0f] p-6 transition hover:border-white/20">
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="rounded-full bg-white/5 px-2.5 py-1 font-medium text-gray-300">{lead.source_platform}</span>
                  <span className={`rounded-full px-2.5 py-1 font-semibold ${score >= 80 ? "bg-emerald-500/15 text-emerald-300" : "bg-blue-600/15 text-blue-200"}`}>
                    {tL(lang, "Encaje", "Fit")} {Math.min(100, score)}%
                  </span>
                  {when ? (
                    <span className={`rounded-full px-2.5 py-1 ${stale ? "bg-amber-500/10 text-amber-300" : "bg-white/5 text-gray-400"}`}>
                      {tL(lang, "Publicado", "Posted")} {ago(when, lang)}
                    </span>
                  ) : (
                    <span className="rounded-full bg-white/5 px-2.5 py-1 text-gray-500">{tL(lang, "Fecha desconocida", "Unknown date")}</span>
                  )}
                  {lead.post_language && <span className="rounded-full bg-white/5 px-2.5 py-1 uppercase text-gray-400">{lead.post_language}</span>}
                  {lead.location_country && <span className="rounded-full bg-white/5 px-2.5 py-1 text-gray-400">📍 {lead.location_country}</span>}
                  {lead.outreach_status === CONTACTED && <span className="rounded-full bg-blue-600/15 px-2.5 py-1 text-blue-200">{tL(lang, "Contactado", "Contacted")}</span>}
                  {lead.outreach_status === "REPLIED" && <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-300">{tL(lang, "Te contestó", "Replied")}</span>}
                  {lead.outreach_status === "JOINED" && <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-amber-300">⭐ {tL(lang, "Se unió", "Joined")}</span>}
                </div>

                {lead.snippet ? (
                  <blockquote className="mt-4 border-l-2 border-blue-500/50 pl-4 text-[16px] leading-relaxed text-white">“{lead.snippet}”</blockquote>
                ) : null}
                <p className="mt-3 text-[14px] text-gray-400">{lead.detected_friction}</p>

                {lead.bunker_brain_draft && (
                  <div className="mt-4 rounded-2xl bg-white/[0.03] p-4">
                    <p className="text-[12px] font-medium text-gray-500">{tL(lang, "Mensaje sugerido (lo envías tú)", "Suggested message (you send it)")}</p>
                    <p className="mt-1 whitespace-pre-line text-[14px] leading-relaxed text-gray-200">{lead.bunker_brain_draft}</p>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => handleContact(lead)}
                    className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-gray-200"
                  >
                    <Copy size={15} /> {tL(lang, "Copiar mensaje y abrir", "Copy message and open")}
                  </button>
                  <a
                    href={lead.target_handle}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-gray-300 transition hover:text-white"
                  >
                    <ExternalLink size={15} /> {tL(lang, "Ver publicación", "View post")}
                  </a>
                  {lead.outreach_status === CONTACTED && (
                    <>
                      <button onClick={() => setStatus(lead, "REPLIED")} className="rounded-xl border border-emerald-500/30 px-4 py-2.5 text-sm text-emerald-300 hover:bg-emerald-500/10">
                        {tL(lang, "Me contestó", "They replied")}
                      </button>
                    </>
                  )}
                  {lead.outreach_status === "REPLIED" && (
                    <button onClick={() => setStatus(lead, "JOINED")} className="rounded-xl border border-amber-400/30 px-4 py-2.5 text-sm text-amber-300 hover:bg-amber-400/10">
                      {tL(lang, "Se unió a mi comunidad", "Joined my community")}
                    </button>
                  )}
                  <button
                    onClick={() => handleDiscard(lead)}
                    className="ml-auto flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm text-gray-500 transition hover:text-red-400"
                    title={tL(lang, "Descartar", "Discard")}
                  >
                    <Trash2 size={15} /> {tL(lang, "No me sirve", "Not useful")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
