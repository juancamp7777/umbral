import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Llave de servidor: la nueva (sb_secret_..., la llamada "default") y, mientras siga activa,
// la vieja service_role. Así el informe sigue funcionando cuando se apaguen las llaves viejas.
function serverKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
    if (typeof keys?.default === "string" && keys.default) return keys.default;
  } catch {
    // Sin llaves nuevas: se usa la vieja.
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
}

serve(async (_req) => {
  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", serverKey(), {
    auth: { persistSession: false },
  });

  const { data: attacks } = await supabase
    .from("security_honeypot")
    .select("*")
    .gte(
      "created_at",
      new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    );

  const total = attacks?.length || 0;

  const report =
    `📊 *INFORME SEMANAL DE DEFENSA - UMBRAL* 🛡️\n\n` +
    `*Total de ataques interceptados:* ${total}\n` +
    `*Estado del Búnker:* INVIOLADO ✅\n\n` +
    `_Soberanía asegurada en umbral.network_`;

  await fetch(
    `https://api.telegram.org/bot${Deno.env.get("TELEGRAM_BOT_TOKEN")}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: Deno.env.get("TELEGRAM_CHAT_ID"),
        text: report,
        parse_mode: "Markdown",
      }),
    },
  );

  return new Response(JSON.stringify({ sent: true }), { status: 200 });
});
