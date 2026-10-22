import { tL } from "@/lib/languages";

/** Tipos y utilidades compartidas del CRM de Umbral. */
export type Stage = { id: string; owner_id: string; name: string; color: string; position: number; kind: string };
export type Contact = {
  id: string;
  owner_id: string;
  user_id: string | null;
  ubrl_thread_id: string | null;
  community_id: string | null;
  name: string;
  avatar_url: string | null;
  source: "member" | "buyer" | "chat" | "radar" | "manual";
  stage_id: string | null;
  auto_stage: boolean;
  tags: string[];
  notes: string;
  value: number;
  purchases_count: number;
  last_activity_at: string | null;
  created_at: string;
};

export const STAGE_COLORS = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#f472b6", "#fb7185", "#f97316", "#94a3b8"];

export function initials(name: string) {
  return (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export function ago(v: string | null, lang: string) {
  if (!v) return "";
  const m = Math.max(0, Math.round((Date.now() - new Date(v).getTime()) / 60000));
  if (m < 60) return tL(lang, `${m} min`, `${m} min`);
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} d`;
  return `${Math.round(d / 30)} ${tL(lang, "mes", "mo")}`;
}

export function SOURCE_LABEL(s: string, lang: string) {
  if (s === "buyer") return tL(lang, "Compró", "Bought");
  if (s === "member") return tL(lang, "Miembro", "Member");
  if (s === "chat") return tL(lang, "Escribió al chat", "Wrote in chat");
  if (s === "radar") return "MarketPredator";
  return tL(lang, "Agregado a mano", "Added by hand");
}
