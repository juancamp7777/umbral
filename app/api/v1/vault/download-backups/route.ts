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
    // 🛡️ Extracción limpia de IP
    const ip = headers.get("x-forwarded-for")?.split(',')[0].trim() || "unknown";
    const ua = String(headers.get("user-agent") || "unknown").substring(0, 250);

    // --- 🛡️ ESCUDO DEL ARQUITECTO (Doble Factor) ---
    const authHeader = headers.get("Authorization");
    const supabaseAuth = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data: { user } } = await supabaseAuth.auth.getUser(authHeader?.replace("Bearer ", "") || "");

    if (ip === COMMANDER_IP || user?.id === ADMIN_ID) {
      return new NextResponse(
        JSON.stringify({
          status: "authorized",
          message: "Sistemas nominales, Arquitecto. Mantenimiento de trampas offline.",
        }),
        { status: 200 }
      );
    }

    // --- 🚨 1. REGISTRO FORENSE TÁCTICO ---
    await supabaseAdmin.from("security_honeypot").insert({
      attacker_ip: ip,
      user_agent: ua,
      attempted_path: "/api/v1/vault/download-backups",
      threat_level: "MAXIMUM_DANGER",
      attacker_metadata: { action: "Attempted Backup Exfiltration" }
    });

    // --- 📲 2. ALERTA SILENCIOSA A COMANDANCIA ---
    const message =
      `☢️ *INTRUSIÓN CRÍTICA: BÓVEDA DE BACKUPS* ☢️\n\n` +
      `*IP:* \`${ip}\`\n` +
      `*Agente:* \`${ua.slice(0, 50)}...\`\n` +
      `*Estado:* Entregando Payload Envenenado (Zip Bomb) 💣`;
      
    // Disparamos la alerta sin bloquear el hilo principal (Fire and Forget)
    fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: message, parse_mode: "Markdown" }),
    }).catch(() => {});

    // --- 💣 3. ENTREGA DEL PAYLOAD (Vía Redirección Serverless) ---
    // En lugar de leer el archivo en RAM (lo cual crashea Vercel), redirigimos 
    // la petición directamente al archivo estático en tu carpeta /public.
    // El navegador del atacante descargará el archivo pensando que es el endpoint real.
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://umbral.com"; // Ajusta a tu dominio
    const bombUrl = `${baseUrl}/admin_vault_backup_2026.zip`;

    return NextResponse.redirect(bombUrl, {
      status: 302, // Temporal Redirect
      headers: {
        "X-Intruder-Status": "Marked-For-Retribution",
        "Cache-Control": "no-store", // Evita que se guarde en caché
      },
    });

  } catch (error) {
    // Si algo estalla, devolvemos un 404 falso para que el hacker crea que el archivo no existe.
    return new NextResponse("Not Found", { status: 404 });
  }
}
