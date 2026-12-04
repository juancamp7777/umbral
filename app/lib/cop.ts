/**
 * 🇨🇴 Precio en pesos colombianos de un monto en dólares.
 * Lo usan el servidor (que decide el cobro) y el navegador (que lo muestra antes de pagar), así
 * que la cuenta tiene que ser idéntica en los dos: pesos por dólar que fija el admin, redondeado
 * hacia arriba a la centena. Ejemplo: US$29 a 3.500 = $101.500.
 */

/** Pesos por dólar con que arranca el panel del admin (TRM de comienzos de diciembre de 2026). */
export const DEFAULT_COP_PER_USD = 3500;
/** Límites razonables para que un error de dedo no cobre 10 veces más (o menos). */
export const MIN_COP_PER_USD = 2000;
export const MAX_COP_PER_USD = 8000;

export function copFromUsd(usd: number, copPerUsd: number): number {
  const cents = Math.round(Number(usd) * 100);
  const rate = Math.round(Number(copPerUsd));
  if (!(cents > 0) || !(rate > 0)) return 0;
  const pesos = (cents * rate) / 100;
  return Math.ceil(pesos / 100 - 1e-9) * 100;
}

/** "$101.500 COP": con punto de miles, igual en todos los idiomas para que no se confunda. */
export function formatCop(pesos: number): string {
  return `$${Math.round(pesos).toLocaleString("es-CO")} COP`;
}
