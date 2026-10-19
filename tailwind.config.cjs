/** @type {import('tailwindcss').Config} */

// 🎨 Helper: una escala Tailwind (50..950) que resuelve a variables CSS.
// Los valores reales viven en :root (globals.css) y se sobreescriben por tenant.
const varScale = (name) => {
  const stops = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
  return Object.fromEntries(
    stops.map((s) => [s, `rgb(var(--${name}-${s}) / <alpha-value>)`]),
  );
};

module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // 🎨 WHITE-LABEL + MARCA:
      // blue (brand histórico) e indigo → escala de MARCA (--brand-*), violeta por defecto.
      // emerald → escala de ACENTO/dinero (--accent-*), verde por defecto.
      // Los DEFAULTS (globals.css :root) son los colores actuales exactos → el maestro
      // se ve idéntico; un tenant con marca propia sobreescribe las vars en runtime.
      // Reversible: para volver al tema fijo, bastaría poner hex aquí de nuevo.
      colors: {
        blue: varScale("brand"),
        indigo: varScale("brand"),
        emerald: varScale("accent"),
      },
      // ✍️ Tipografía: Archivo para todo (limpia, técnica, legible) y Bricolage Grotesque
      // para los títulos grandes (font-display). Se cargan en el <head> del layout.
      fontFamily: {
        sans: ["Archivo", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["'Bricolage Grotesque'", "Archivo", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
