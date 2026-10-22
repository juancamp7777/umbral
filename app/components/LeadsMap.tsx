"use client";

import { ComposableMap, Geographies, Geography, Graticule, Marker, Sphere } from "react-simple-maps";

/**
 * 🗺️ Mapa del radar: dibuja un punto por país con cuántas personas se encontraron ahí, y en
 * blanco los nodos conectados ahora. Solo pinta lo que recibe (no consulta nada): así el mapa
 * muestra exactamente la misma lista que se ve al lado, sin desfases.
 */

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

export type MapPoint = {
  key: string;
  lat: number;
  lng: number;
  count: number;
  label: string;
  /** Encaje alto (se pinta en verde). */
  strong?: boolean;
};

export default function LeadsMap({
  points,
  nodes = [],
  ariaLabel,
  className = "",
}: {
  points: MapPoint[];
  /** Nodos conectados ahora (punto blanco en el centro de su país). */
  nodes?: { lat?: number; lng?: number }[];
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div className={`relative rounded-2xl bg-black/30 border border-white/[0.04] overflow-hidden ${className}`} role="img" aria-label={ariaLabel}>
      <ComposableMap projectionConfig={{ scale: 150 }} style={{ width: "100%", height: "100%" }}>
        <Sphere id="radar-sphere" stroke="#1e293b" strokeWidth={0.5} fill="transparent" />
        <Graticule stroke="#1e293b" strokeWidth={0.3} />
        <Geographies geography={GEO_URL}>
          {({ geographies }: { geographies: any[] }) =>
            geographies.map((geo) => <Geography key={geo.rsmKey} geography={geo} fill="#0a0a0f" stroke="#1e293b" strokeWidth={0.5} tabIndex={-1} />)
          }
        </Geographies>
        {points.map((p) => {
          const r = 4 + Math.min(8, Math.sqrt(p.count) * 2.2);
          const color = p.strong ? "#34d399" : "rgb(var(--brand-400, 167 139 250))";
          return (
            <Marker key={p.key} coordinates={[p.lng, p.lat]}>
              <title>{`${p.label}: ${p.count}`}</title>
              <circle r={r * 2.2} style={{ fill: color }} opacity={0.15} />
              <circle r={r} style={{ fill: color }} opacity={0.9} stroke="#000" strokeWidth={0.6} />
            </Marker>
          );
        })}
        {nodes
          .filter((n) => Number.isFinite(n.lat) && Number.isFinite(n.lng))
          .map((n, i) => (
            <Marker key={`node-${i}`} coordinates={[Number(n.lng), Number(n.lat)]}>
              <circle r={7} fill="#ffffff" className="animate-ping" opacity={0.25} />
              <circle r={3} fill="#ffffff" />
            </Marker>
          ))}
      </ComposableMap>
    </div>
  );
}
