/**
 * 🏷️ Logos de marca blanca: validación de archivos (servidor).
 * Acepta PNG, JPG, WEBP y SVG de hasta 1 MB. El tipo se comprueba por el contenido, no por el nombre.
 * Los SVG pueden traer código, así que se rechazan los que tengan scripts, eventos (onload=…),
 * enlaces javascript:, objetos incrustados o referencias externas.
 */

export const LOGO_MAX_BYTES = 1024 * 1024;

export type LogoFile = { mime: "image/png" | "image/jpeg" | "image/webp" | "image/svg+xml"; ext: string; bytes: Buffer };

export type LogoError = "FORMAT" | "TOO_BIG" | "UNSAFE_SVG" | "EMPTY";

export function sniffLogo(bytes: Buffer): LogoFile["mime"] | null {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  const head = bytes.subarray(0, 2048).toString("utf8").replace(/^﻿/, "").trimStart().toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg")) || (head.startsWith("<!--") && head.includes("<svg"))) return "image/svg+xml";
  return null;
}

/** ¿El SVG es seguro para mostrarse como logo? */
export function svgIsSafe(text: string): boolean {
  const t = text.toLowerCase();
  if (/<script[\s>/]/.test(t)) return false;
  if (/\son[a-z]+\s*=/.test(t)) return false;
  if (/javascript\s*:/.test(t) || /vbscript\s*:/.test(t)) return false;
  if (/<(foreignobject|iframe|embed|object|audio|video|animate|set|handler|listener)[\s>/]/.test(t)) return false;
  if (/<!entity/.test(t) || /<!doctype/.test(t)) return false;
  // Solo se permiten referencias internas (#id) o imágenes incrustadas (data:image/…)
  const refs = t.match(/(?:xlink:)?href\s*=\s*["'][^"']*["']/g) || [];
  for (const r of refs) {
    const v = r.replace(/^[^=]*=\s*["']/, "").replace(/["']$/, "").trim();
    if (!(v.startsWith("#") || /^data:image\/(png|jpe?g|webp|gif);base64,/.test(v))) return false;
  }
  if (/url\(\s*["']?\s*(?!#)/.test(t)) return false;
  if (/@import/.test(t)) return false;
  return true;
}

export function parseLogo(dataUrl: unknown): { ok: true; file: LogoFile } | { ok: false; error: LogoError } {
  if (typeof dataUrl !== "string") return { ok: false, error: "EMPTY" };
  const m = dataUrl.match(/^data:([a-z0-9+./-]+);base64,([A-Za-z0-9+/=]+)$/i);
  if (!m) return { ok: false, error: "FORMAT" };
  const bytes = Buffer.from(m[2], "base64");
  if (!bytes.length) return { ok: false, error: "EMPTY" };
  if (bytes.length > LOGO_MAX_BYTES) return { ok: false, error: "TOO_BIG" };
  const mime = sniffLogo(bytes);
  if (!mime) return { ok: false, error: "FORMAT" };
  if (mime === "image/svg+xml" && !svgIsSafe(bytes.toString("utf8"))) return { ok: false, error: "UNSAFE_SVG" };
  const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/svg+xml": "svg" }[mime];
  return { ok: true, file: { mime, ext, bytes } };
}

/** Solo se aceptan logos que vivan en nuestro almacenamiento de marcas. */
export function isBrandLogoUrl(url: unknown): boolean {
  if (typeof url !== "string") return false;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  return !!base && url.startsWith(`${base}/storage/v1/object/public/tenant-brand/`) && url.length <= 500;
}
