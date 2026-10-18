// 🎨 WHITE-LABEL — generación del tema por tenant
//
// A partir de UN color de marca + UN color de acento (hex de la fila tenants),
// genera un ramp de 11 tonos (50..950) como variables CSS "R G B" (canales,
// para usarse con rgb(var(--x) / <alpha-value>) en Tailwind).
//
// IMPORTANTE: los valores POR DEFECTO viven en globals.css (:root) y son los
// EXACTOS de hoy (violeta + emerald), así que el tenant maestro se ve idéntico
// y NO se le inyecta nada. Esto solo se usa para tenants con marca propia.

import type { Tenant } from "./tenant-constants";
import { MASTER_TENANT_ID } from "./tenant-constants";

const STOPS: Record<string, number> = {
  "50": 0.975, "100": 0.95, "200": 0.88, "300": 0.78, "400": 0.66,
  "500": 0.555, "600": 0.47, "700": 0.39, "800": 0.32, "900": 0.27, "950": 0.16,
};

function hexToRgb(hex: string): [number, number, number] | null {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  const d = max - min;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgbChannels(h: number, s: number, l: number): string {
  let r: number, g: number, b: number;
  if (s === 0) { r = g = b = l; }
  else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  return `${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)}`;
}

// Ramp de 11 variables (prefijo = "brand" | "accent") a partir de un hex base.
function rampVars(prefix: string, hex: string): string[] {
  const rgb = hexToRgb(hex);
  if (!rgb) return [];
  const [h, s] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  // Saturación mínima para que tonos claros no se laven del todo.
  const sat = Math.max(s, 0.35);
  return Object.entries(STOPS).map(
    ([stop, L]) => `--${prefix}-${stop}: ${hslToRgbChannels(h, sat, L)};`,
  );
}

// CSS a inyectar en <head> para un tenant con marca propia.
// Devuelve "" para el maestro (usa los defaults de globals.css → idéntico).
export function tenantThemeCss(tenant: Tenant): string {
  if (!tenant || tenant.id === MASTER_TENANT_ID) return "";
  const vars = [
    ...rampVars("brand", tenant.brand_primary || "#9333ea"),
    ...rampVars("accent", tenant.brand_accent || "#10b981"),
  ];
  if (vars.length === 0) return "";
  return `:root{${vars.join("")}}`;
}
