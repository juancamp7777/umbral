import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";
const COMMANDER_IP = "181.118.147.27";

export async function GET(request: Request) {
  try {
    const { headers } = request;
    const ip = headers.get("x-forwarded-for")?.split(',')[0].trim() || "unknown";
    const ua = headers.get("user-agent") || "unknown";

    // 🛡️ 1. ESCUDO DE ADMINISTRADOR (Doble Factor: IP + Sesión)
    const authHeader = headers.get("Authorization");
    const supabaseAuth = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data: { user } } = await supabaseAuth.auth.getUser(authHeader?.replace("Bearer ", "") || "");

    if (ip === COMMANDER_IP || user?.id === ADMIN_ID) {
      return new NextResponse("Admin Access: Sincronía detectada. Trampa inactiva para el Operador.", { status: 200 });
    }

    // 🚨 2. REGISTRO EN EL HONEYPOT
    await supabaseAdmin.from("security_honeypot").insert({
      attacker_ip: ip,
      attempted_path: "/api/v1/vault/legal-assets",
      threat_level: "LETHAL",
      attacker_metadata: { 
        action: "Exfiltración de Contrato Serie A", 
        user_agent: ua 
      },
    });

    // 📲 3. ALERTA DE TELEGRAM (Guerra Informativa)
    const message = 
      `⚠️ *EXFILTRACIÓN DETECTADA: DOCUMENTOS LEGALES* ⚠️\n\n` +
      `*Archivo:* \`Contrato_Inversores_SerieA_2026.pdf\`\n` +
      `*IP:* \`${ip}\`\n` +
      `*Acción:* Entregando Canary Token... 🛰️`;

    fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: message, parse_mode: "Markdown" }),
    }).catch(() => {});

    // 💣 4. ENTREGA DEL CANARY (Vía Redirección)
    // Redirigimos al archivo real en /public. El "Canary Token" dentro del PDF
    // hará su trabajo una vez que el atacante lo abra en su computadora.
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://umbral.com";
    const fileUrl = `${baseUrl}/Contrato_Inversores_SerieA_2026.pdf`;

    return NextResponse.redirect(fileUrl, {
      status: 302,
      headers: {
        "X-Intruder-Marked": "LETHAL_ASSET_ACQUIRED",
        "Cache-Control": "no-store",
      },
    });

  } catch (err) {
    return new NextResponse("File Not Found", { status: 404 });
  }
}
