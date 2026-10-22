"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { tL } from "@/lib/languages";
import LeadsMap, { type MapPoint } from "./LeadsMap";

/**
 * 🌍 Mapa público de MarketPredator (página de venta): en qué países encontró el radar gente
 * pidiendo ayuda, sumando los resultados de todos, sin nombres, enlaces ni mensajes
 * (vista anónima radar_map_public).
 * Antes este mapa también ubicaba por IP a cada visitante y compartía su ciudad con los demás
 * ("operadores"), y su contador solo sumaba los puntos con coordenadas: se quitó lo primero y el
 * contador ahora dice exactamente qué cuenta.
 */

type Row = { lat: number; lng: number; hits: number; source_platform: string | null; location_country: string | null };

export default function GlobalTelemetryMap({ lang }: { lang: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from("radar_map_public")
      .select("lat, lng, hits, source_platform, location_country")
      .then(({ data }) => {
        if (alive) setRows((data as Row[]) || []);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Un punto por país; las redes, aparte, para la lista de la derecha.
  const points: MapPoint[] = [];
  const platforms = new Map<string, number>();
  for (const r of rows || []) {
    const hits = Number(r.hits) || 0;
    const key = String(r.location_country || `${r.lat},${r.lng}`);
    const prev = points.find((p) => p.key === key);
    if (prev) prev.count += hits;
    else points.push({ key, lat: Number(r.lat), lng: Number(r.lng), count: hits, label: String(r.location_country || "") });
    const platform = String(r.source_platform || "").trim();
    if (platform) platforms.set(platform, (platforms.get(platform) || 0) + hits);
  }
  points.sort((a, b) => b.count - a.count);
  const total = points.reduce((n, p) => n + p.count, 0);
  const topPlatforms = [...platforms].sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <div className="w-full rounded-[32px] border border-white/10 bg-black/40 p-6 md:p-8 backdrop-blur-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl font-bold text-white">{tL(lang, "Dónde está la gente que pide ayuda", "Where people asking for help are")}</h3>
          <p className="mt-1 text-sm text-gray-400">
            {tL(lang, "Lo que el radar ha encontrado, por país. Sin nombres ni mensajes.", "What the radar has found, by country. No names or messages.")}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl font-bold text-white tabular-nums">{rows === null ? "…" : total}</p>
          <p className="text-[12px] text-gray-500">{tL(lang, "personas con país conocido", "people with a known country")}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_220px]">
        <LeadsMap
          points={points}
          ariaLabel={tL(lang, "Mapa con los países donde el radar encontró personas", "Map of the countries where the radar found people")}
          className="h-[300px] md:h-[420px]"
        />
        <div className="space-y-5 text-sm">
          {rows !== null && points.length === 0 ? (
            <p className="text-gray-500">
              {tL(
                lang,
                "El mapa se llena a medida que el radar encuentra a personas que dicen dónde están.",
                "The map fills up as the radar finds people who say where they are.",
              )}
            </p>
          ) : (
            <>
              <ul className="space-y-2" aria-label={tL(lang, "Países", "Countries")}>
                {points.slice(0, 8).map((p) => (
                  <li key={p.key} className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-2">
                    <span className="text-gray-200">{p.label}</span>
                    <span className="tabular-nums text-gray-400">{p.count}</span>
                  </li>
                ))}
              </ul>
              {topPlatforms.length > 0 && (
                <div>
                  <p className="text-[12px] text-gray-500 mb-2">{tL(lang, "Dónde lo publicaron", "Where they posted it")}</p>
                  <ul className="flex flex-wrap gap-2">
                    {topPlatforms.map(([name, n]) => (
                      <li key={name} className="rounded-full bg-white/5 px-3 py-1 text-[12px] text-gray-300">
                        {name} <span className="text-gray-500 tabular-nums">{n}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
