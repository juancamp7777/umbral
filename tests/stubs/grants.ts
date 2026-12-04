// Doble de prueba de lib/grants: registra las entregas y puede fallar a propósito.
export const calls: any[] = [];
export const control = { fail: false };
export function creditsForAmount(amount: number): number {
  if (amount >= 9 && amount < 15) return 50;
  if (amount >= 28 && amount < 40) return 250;
  if (amount >= 98) return 1000;
  return 0;
}
export async function grantUmbralProduct(_admin: any, input: any) {
  calls.push(input);
  if (control.fail) return { ok: false, reason: "FALLO_DE_PRUEBA" };
  return { ok: true };
}
