import { supabase } from "@/lib/supabaseClient";

/**
 * Cabeceras JSON con la sesión actual ("Authorization: Bearer <token>") para llamar a las
 * rutas /api que exigen sesión (IA, sala en vivo, pagos).
 */
export async function authJsonHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return {
    "Content-Type": "application/json",
    ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
  };
}
