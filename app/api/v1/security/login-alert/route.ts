import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // 🛡️ 1. SANITIZACIÓN DE CARGA (Evita colapso por Payload Gigante)
    // Forzamos a que sea un string y cortamos en 100 caracteres.
    const email = String(body.email || "").substring(0, 100); 
    
    // Extraemos la IP real (a veces x-forwarded-for trae varias IPs separadas por coma)
    const ip = request.headers.get("x-forwarded-for")?.split(',')[0].trim() || "unknown";

    // 🛡️ 2. SISTEMA ANTI-SPAM (Protección del Token de Telegram)
    // Buscamos si esta misma IP ya activó la alarma en los últimos 5 minutos
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60000).toISOString();
    const { data: recentAttacks } = await supabaseAdmin
      .from("security_honeypot")
      .select("id")
      .eq("attacker_ip", ip)
      .gte("created_at", fiveMinutesAgo)
      .limit(1);

    // 3. REGISTRO EN LA BÓVEDA (Siempre guardamos la evidencia)
    await supabaseAdmin.from("security_honeypot").insert({
      attacker_ip: ip,
      attempted_path: "/login-injection-attempt",
      threat_level: "CRITICAL",
      attacker_metadata: { email_used: email, system: "Login Shield" },
    });

    // 🛡️ 4. ALERTA INTELIGENTE
    // Solo enviamos el Telegram si es un ataque NUEVO (no spameado en los últimos 5 min)
    if (!recentAttacks || recentAttacks.length === 0) {
      const message =
        `🚨 *ALERTA DE INTRUSIÓN* 🚨\n\n` +
        `*Sistema:* Login Shield\n` +
        `*IP:* \`${ip}\`\n` +
        `*Email Intentado:* \`${email}\`\n` +
        `*Nivel:* CRITICAL 🛡️`;

      await sendTelegramAlert(message);
    } else {
      console.log(`🔇 Ataque repetido de ${ip} bloqueado del bot para evitar Spam.`);
    }

    // 5. CORTINA DE HUMO (Estética intacta)
    // Siempre devolvemos éxito para que el atacante crea que todo funciona y siga cayendo en la trampa.
    return new NextResponse(JSON.stringify({ status: "logged" }), {
      status: 200,
    });
  } catch (err) {
    // Error silencioso para no dar pistas al enemigo
    return new NextResponse(JSON.stringify({ status: "logged" }), { status: 200 });
  }
}

// Función de mensajería táctica (Intacta)
async function sendTelegramAlert(text: string) {
  try {
    await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID,
          text: text,
          parse_mode: "Markdown",
        }),
      },
    );
  } catch (e) {
    console.error("Error Telegram Alert:", e);
  }
}
