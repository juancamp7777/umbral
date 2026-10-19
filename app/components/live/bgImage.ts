"use client";

/** Fondo virtual "Umbral" (se dibuja en el navegador con los colores de la marca). */
let umbralBg: string | null = null;
export function umbralPreviewBg(): string {
  if (umbralBg) return umbralBg;
  const c = document.createElement("canvas");
  c.width = 1280;
  c.height = 720;
  const g = c.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const brand = (css.getPropertyValue("--brand-600") || "147 51 234").trim().split(/\s+/).join(",");
  const accent = (css.getPropertyValue("--accent-500") || "16 185 129").trim().split(/\s+/).join(",");
  g.fillStyle = "#050505";
  g.fillRect(0, 0, 1280, 720);
  const glow = (x: number, y: number, r: number, rgb: string, a: number) => {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${rgb},${a})`);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1280, 720);
  };
  glow(260, 160, 620, brand, 0.55);
  glow(1100, 640, 520, accent, 0.22);
  g.strokeStyle = "rgba(255,255,255,0.045)";
  g.lineWidth = 1;
  for (let x = 0; x <= 1280; x += 48) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 720);
    g.stroke();
  }
  for (let y = 0; y <= 720; y += 48) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(1280, y);
    g.stroke();
  }
  umbralBg = c.toDataURL("image/jpeg", 0.9);
  return umbralBg;
}
