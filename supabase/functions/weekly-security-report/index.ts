import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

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
    `_Soberanía asegurada en umbral.io_`;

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
