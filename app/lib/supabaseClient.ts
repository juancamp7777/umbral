import { createClient } from "@supabase/supabase-js";

// Usamos "as string" o un valor por defecto para calmar a TypeScript
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

// Esta validación es extra segura
if (!supabaseUrl || !supabaseAnonKey) {
  console.error("Error: Supabase env vars are missing!");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
