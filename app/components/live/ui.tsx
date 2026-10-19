"use client";
import React, { useEffect, useRef } from "react";

/** Botón del dock de la sala (con etiqueta flotante y estado). */
export function DockButton({
  icon,
  label,
  onClick,
  active,
  tone = "default",
  badge,
  disabled,
  pressed,
  className = "",
  kbd,
  id,
  noTip,
}: {
  noTip?: boolean;
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  active?: boolean;
  tone?: "default" | "danger" | "rec" | "accent" | "off";
  badge?: number | string | null;
  disabled?: boolean;
  pressed?: boolean;
  className?: string;
  kbd?: string;
  id?: string;
}) {
  const tones: Record<string, string> = {
    default: active
      ? "bg-white text-black hover:bg-white/90"
      : "bg-white/[0.06] text-white hover:bg-white/[0.12]",
    off: "bg-red-500/15 text-red-300 hover:bg-red-500/25 ring-1 ring-inset ring-red-400/30",
    danger: "bg-red-600 text-white hover:bg-red-500",
    rec: active ? "bg-red-600 text-white hover:bg-red-500" : "bg-white/[0.06] text-white hover:bg-white/[0.12]",
    accent: active ? "bg-blue-500 text-white hover:bg-blue-400" : "bg-white/[0.06] text-white hover:bg-white/[0.12]",
  };
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={pressed}
      title={kbd ? `${label} (${kbd})` : label}
      className={`group relative flex h-11 min-w-[44px] shrink-0 items-center justify-center rounded-2xl px-3 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-35 ${tones[tone]} ${className}`}
    >
      {icon}
      {badge !== undefined && badge !== null && badge !== 0 && badge !== "" && (
        <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-emerald-400 px-1 text-center text-[10px] font-bold leading-[18px] text-black">
          {badge}
        </span>
      )}
      <span className={`pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black/90 px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity group-hover:opacity-100 ${noTip ? "hidden" : "hidden md:block"}`}>
        {label}
        {kbd && <span className="ml-1.5 text-white/40">{kbd}</span>}
      </span>
    </button>
  );
}

/** Menú flotante que se cierra al hacer clic afuera o con Escape. */
export function Popover({
  open,
  onClose,
  children,
  className = "",
  align = "center",
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
  align?: "center" | "left" | "right";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const t = setTimeout(() => {
      document.addEventListener("mousedown", onDown);
      document.addEventListener("touchstart", onDown);
    }, 0);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  const pos = align === "left" ? "left-0" : align === "right" ? "right-0" : "left-1/2 -translate-x-1/2";
  return (
    <div
      ref={ref}
      role="dialog"
      className={`absolute bottom-[calc(100%+10px)] z-50 w-max max-w-[min(92vw,360px)] rounded-2xl border border-white/10 bg-[#0e0e13]/95 p-2 text-sm text-white shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl ${pos} ${className}`}
    >
      {children}
    </div>
  );
}

export function MenuItem({
  icon,
  children,
  onClick,
  active,
  hint,
  danger,
  disabled,
  toggle,
}: {
  icon?: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  hint?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  /** Opción de prender/apagar: muestra un interruptor a la derecha. */
  toggle?: boolean;
}) {
  const highlighted = active && !toggle;
  return (
    <button
      type="button"
      role={toggle ? "switch" : undefined}
      aria-checked={toggle ? !!active : undefined}
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition-colors disabled:opacity-40 ${
        highlighted ? "bg-blue-500/15 text-white" : danger ? "text-red-300 hover:bg-red-500/10" : "text-white/85 hover:bg-white/[0.06]"
      }`}
    >
      {icon && <span className={`shrink-0 ${active ? "text-blue-300" : "text-white/55"}`}>{icon}</span>}
      <span className="flex-1">{children}</span>
      {hint && <span className="shrink-0 text-[11px] text-white/40">{hint}</span>}
      {toggle && (
        <span className={`h-4 w-7 shrink-0 rounded-full p-0.5 transition-colors ${active ? "bg-blue-500" : "bg-white/15"}`} aria-hidden>
          <span className={`block h-3 w-3 rounded-full bg-white transition-transform ${active ? "translate-x-3" : ""}`} />
        </span>
      )}
    </button>
  );
}

const AVATAR_HUES = [262, 280, 300, 230, 200, 160, 330, 20];

export function hueFor(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return AVATAR_HUES[h % AVATAR_HUES.length];
}

export function initials(name: string): string {
  const parts = String(name || "?").trim().split(/\s+/).filter(Boolean);
  const a = parts[0]?.[0] || "?";
  const b = parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] || "";
  return (a + b).toUpperCase();
}

export function Avatar({ id, name, size = 40, ring }: { id: string; name: string; size?: number; ring?: boolean }) {
  const hue = hueFor(id || name);
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white ${ring ? "ring-2 ring-blue-400 ring-offset-2 ring-offset-black" : ""}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.36)),
        background: `radial-gradient(120% 120% at 30% 20%, hsl(${hue} 85% 62%), hsl(${hue} 70% 32%))`,
      }}
    >
      {initials(name)}
    </span>
  );
}

export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")}` : `${m}:${String(ss).padStart(2, "0")}`;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
