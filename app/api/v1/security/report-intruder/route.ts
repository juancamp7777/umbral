import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // 🛡️ 1. SANITIZACIÓN DE CARGA (Evita desbordamientos de memoria)
    const path = String(body.path || "unknown_vault_path").substring(0, 200);
    const ip = request.headers.get("x-forwarded-for")?.split(',')[0].trim() || "unknown";
    const userAgent = String(request.headers.get("user-agent") || "unknown").substring(0, 250);

    // Encapsulamos la metadata del atacante. Si es un objeto gigante, lo convertimos a texto y lo cortamos.
    const rawMetadata = typeof body.metadata === 'object' ? JSON.stringify(body.metadata) : String(body.metadata || "{}");
    const safeMetadata = rawMetadata.substring(0, 500);

    // 🛡️ 2. SISTEMA ANTI-SPAM (Silenciador de Bot)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60000).toISOString();
    const { data: recentAttacks } = await supabaseAdmin
      .from("security_honeypot")
      .select("id")
      .eq("attacker_ip", ip)
      .eq("attempted_path", path) // Filtramos por la misma ruta
      .gte("created_at", fiveMinutesAgo)
      .limit(1);

    // 3. REGISTRO EN LA BÓVEDA INMUTABLE
    await supabaseAdmin.from("security_honeypot").insert({
      attacker_ip: ip,
      attempted_path: path,
      threat_level: "CRITICAL",
      attacker_metadata: {
        injected_payload: safeMetadata, // 🛡️ Aislado. Ya no puede sobrescribir tus variables.
        user_agent: userAgent,
        system: "Vault Sentinel",
      },
    });

    // 🛡️ 4. ALERTA TÁCTICA INTELIGENTE
    if (!recentAttacks || recentAttacks.length === 0) {
      const message =
        `🚧 *INTENTO DE ACCESO A ZONA PROHIBIDA* 🚧\n\n` +
        `*Ruta:* \`${path}\`\n` +
        `*IP:* \`${ip}\`\n` +
        `*Agente:* \`${userAgent.slice(0, 50)}...\`\n` +
        `*Acción:* Bloqueo Silencioso 🛡️`;

      await fetch(
        `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: process.env.TELEGRAM_CHAT_ID,
            text: message,
            parse_mode: "Markdown",
          }),
        },
      );
    }

    // 5. CORTINA DE HUMO ABSOLUTA
    // Siempre le decimos "intercepted" al atacante, con un código 200 de éxito.
    return new NextResponse(JSON.stringify({ status: "intercepted" }), {
      status: 200,
    });
  } catch (err) {
    // Si algo estalla, el atacante sigue viendo un 200. No le damos el placer del 500.
    return new NextResponse(JSON.stringify({ status: "intercepted" }), { status: 200 });
  }
}
