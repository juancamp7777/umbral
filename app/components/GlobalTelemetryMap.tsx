"use client";

import React, { useEffect, useState } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Marker,
  Sphere,
  Graticule,
} from "react-simple-maps";
import { supabase } from "@/lib/supabaseClient";

// 🛡️ REEMPLAZA LA URL VIEJA POR ESTA:
const geoUrl = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

export default function GlobalTelemetryMap({ lang }: { lang: string }) {
  const [leads, setLeads] = useState<any[]>([]);
  const [operators, setOperators] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. CARGAR LEADS
    async function fetchLeads() {
      const { data } = await supabase
        .from("tactical_leads")
        .select("latitude, longitude, authority_score, location_city")
        .not("latitude", "is", null);

      if (data) {
        setLeads(data);
        // 🛰️ INYECCIÓN DE TELEMETRÍA:
        console.log("📡 Coordenadas de Nodos cargadas:", data.length);
      }
      setLoading(false);
    }
    fetchLeads();

    // 2. CONFIGURAR PRESENCIA Y RASTREO AUTOMÁTICO
    const channel = supabase.channel("umbral_presence", {
      config: { presence: { key: "user" } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const activeUsers = Object.values(state).flat();
        setOperators(activeUsers);
      })
      .on(
        "postgres_changes" as any,
        { event: "INSERT", table: "tactical_leads" },
        (payload: any) => {
          setLeads((prev) => [...prev, payload.new]);
        },
      )
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          // 📡 BYPASS DE SEGURIDAD: Geolocalización por IP (Silenciosa y Global)
          try {
            const response = await fetch("https://ipapi.co/json/");
            const data = await response.json();

            if (data.latitude && data.longitude) {
              channel.track({
                online_at: new Date().toISOString(),
                lat: data.latitude,
                lng: data.longitude,
                city: data.city,
              });
              console.log(
                `🚀 Nodo detectado automáticamente: ${data.city}, ${data.country_name}`,
              );
            } else {
              // Registro básico si la API falla
              channel.track({ online_at: new Date().toISOString() });
            }
          } catch (error) {
            console.error("⚠️ Fallo en el radar de IP:", error);
            channel.track({ online_at: new Date().toISOString() });
          }
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="w-full bg-black/40 border border-white/5 rounded-[40px] p-8 backdrop-blur-3xl relative overflow-hidden">
      {/* 1. HEADER TÁCTICO */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h3 className="text-2xl font-black italic text-blue-500 uppercase tracking-tighter">
            Global Telemetry Matrix
          </h3>
          <p className="text-[9px] font-mono text-blue-400 animate-pulse uppercase tracking-[0.3em]">
            {operators.length > 0
              ? `[ ${operators.length} ${lang === "es" ? "OPERADORES ACTIVOS" : "ACTIVE OPERATORS"} ]`
              : `[ ${lang === "es" ? "ESCANEANDO FRECUENCIAS ALPHA" : "SCANNING ALPHA FREQUENCIES"} ]`}
          </p>
        </div>
        <div className="flex gap-8">
          <div className="text-right border-r border-white/10 pr-8">
            <span className="text-[8px] font-black text-blue-500/50 block uppercase italic">
              {lang === "es" ? "Nodos de Caza" : "Hunting Nodes"}
            </span>
            <span className="text-3xl font-black text-blue-500 italic">
              {leads.length.toString().padStart(2, "0")}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[8px] font-black text-white/50 block uppercase italic">
              {lang === "es" ? "Operadores" : "Operators"}
            </span>
            <span className="text-3xl font-black text-white italic animate-pulse">
              {operators.length.toString().padStart(2, "0")}
            </span>
          </div>
        </div>
      </div>

      {/* 2. CUERPO: GRID DE MAPA + LOGS */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* MAPA (Ocupa 3 columnas) */}
        <div className="lg:col-span-3 relative h-[450px] bg-black/20 rounded-[30px] border border-white/[0.02]">
          <ComposableMap
            projectionConfig={{ scale: 160 }}
            style={{ width: "100%", height: "100%" }}
          >
            <Sphere
              id="sphere"
              stroke="#1e293b"
              strokeWidth={0.5}
              fill="transparent"
            />
            <Graticule id="graticule" stroke="#1e293b" strokeWidth={0.3} />
            <Geographies geography={geoUrl}>
              {({ geographies }: { geographies: any[] }) =>
                geographies.map((geo) => (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill="#070707"
                    stroke="#1e293b"
                    strokeWidth={0.5}
                  />
                ))
              }
            </Geographies>

            {leads.map((marker, i) => (
              <Marker
                key={`lead-${i}`}
                coordinates={[marker.longitude, marker.latitude]}
              >
                <circle
                  r={marker.authority_score > 0.8 ? 3 : 2}
                  fill={marker.authority_score > 0.8 ? "#ef4444" : "#2563eb"}
                />
              </Marker>
            ))}

            {operators.map((op: any, i) => (
              <Marker key={`op-${i}`} coordinates={[op.lng, op.lat]}>
                <circle
                  r={6}
                  fill="#ffffff"
                  className="animate-ping opacity-20"
                />
                <circle
                  r={3}
                  fill="#ffffff"
                  className="shadow-[0_0_15px_#fff]"
                />
              </Marker>
            ))}
          </ComposableMap>
        </div>

        {/* LOGS BLINDADOS */}
        <div className="lg:col-span-1 bg-[#050505] border border-white/5 rounded-[30px] p-6 font-mono overflow-hidden flex flex-col h-[450px]">
          <h4 className="text-[10px] font-black text-gray-500 uppercase mb-4 tracking-widest border-b border-white/5 pb-2">
            Activity_Logs.log
          </h4>
          <div className="space-y-4 overflow-y-auto pr-2 scrollbar-hide">
            {leads
              .slice(-8)
              .reverse()
              .map((lead, i) => (
                <div key={i} className="border-l border-blue-500/30 pl-3 py-1">
                  <p className="text-[7px] text-blue-500/50 uppercase">
                    [{new Date().toLocaleTimeString()}]
                  </p>
                  <p className="text-[9px] text-gray-300 font-bold uppercase italic tracking-tighter">
                    {lead.authority_score > 0.8
                      ? lang === "es"
                        ? "⚠️ OBJETIVO_ALPHA"
                        : "⚠️ ALPHA_TARGET"
                      : lang === "es"
                        ? "📡 SEÑAL_RADAR"
                        : "📡 RADAR_SIGNAL"}
                  </p>
                  <p className="text-[8px] text-gray-600 font-mono leading-tight">
                    LOC: {lead.location_city || "GLOBAL_NODE"}
                    <br />
                    ID: NODE_
                    {Math.random().toString(36).substring(7).toUpperCase()}
                  </p>
                </div>
              ))}
            <div className="pt-4 animate-pulse text-emerald-500 font-black text-[10px]">
              {">"}{" "}
              {lang === "es" ? "ESCANEANDO_CÉLULAS..." : "SCANNING_CELLS..."}
            </div>
          </div>
        </div>
      </div>

      {/* 3. LEYENDA (Debajo del grid) */}
      <div className="mt-8 flex justify-center gap-10 border-t border-white/5 pt-6">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
          <span className="text-[9px] font-black uppercase text-gray-500 tracking-wider">
            {lang === "es" ? "Alpha Detectado" : "Alpha Detected"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-red-600 rounded-full"></div>
          <span className="text-[9px] font-black uppercase text-gray-500 tracking-wider">
            {lang === "es" ? "Objetivo Prioritario" : "Priority Target"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          <span className="text-[9px] font-black uppercase text-gray-500 tracking-wider">
            {lang === "es" ? "Operador Online" : "Operator Online"}
          </span>
        </div>
      </div>
    </div>
  );
}
