// Doble de lib/live-server para probar las rutas: el Supabase de mentira lo pone la prueba.
export const box: { db: any; limited: boolean } = { db: null, limited: false };
export function serviceSupabase() { return box.db; }
export function rateLimited() { return box.limited; }
export function isUuid(v: unknown) { return typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v); }
export async function userFromRequest() { return null; }
