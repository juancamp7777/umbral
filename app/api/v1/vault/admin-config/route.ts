import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// Tu ID de Arquitecto (La llave de respaldo)
const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";
const COMMANDER_IP = "181.118.147.27";

export async function GET(request: Request) {
  const { headers } = request;
  
  // 🛡️ Extracción precisa de la IP del objetivo
  const ip = headers.get("x-forwarded-for")?.split(',')[0].trim() || "unknown";
  const ua = headers.get("user-agent") || "unknown";

  // --- ESCUDO DE ADMINISTRADOR (DOBLE FACTOR: IP + TOKEN) ---
  const authHeader = headers.get("Authorization");
  const supabaseAuth = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const { data: { user } } = await supabaseAuth.auth.getUser(
    authHeader?.replace("Bearer ", "") || ""
  );

  // Si la IP coincide O si tienes tu sesión iniciada (salvavidas por si tu IP cambia)
  if (ip === COMMANDER_IP || user?.id === ADMIN_ID) {
    return new NextResponse(
      JSON.stringify({
        status: "authorized",
        message: "Sistemas nominales, Arquitecto. Acceso seguro garantizado.",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  // --- REGISTRO TÁCTICO INICIAL ---
  await supabaseAdmin.from("security_honeypot").insert({
    attacker_ip: ip,
    attempted_path: "/api/v1/vault/admin-config",
    threat_level: "CRITICAL",
    attacker_metadata: { user_agent: ua, defense_type: "Active Fingerprinting" }
  });

  // --- 💥 NUEVA RESPUESTA DE CONTRAINTELIGENCIA LETA (HTML INYECTADO) ---
  // Cambiamos el JSON por HTML para que el navegador del hacker se vea obligado a ejecutar el script.
  const htmlPayload = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Vault Sentinel - Access Denied</title>
    </head>
    <body style="background-color: #050505; color: #ff3333; font-family: monospace; padding: 40px; text-align: center;">
      <h2 style="text-transform: uppercase; letter-spacing: 0.2em;">System Warning</h2>
      <p>Intruder signature detected. Location logged.</p>
      <p>Tracking ID: TRK-${Buffer.from(ip).toString("base64").substring(0, 12)}</p>
      <p class="blink" style="animation: blinker 1s linear infinite;">ENCRYPTING_INTRUDER_SESSION...</p>
      
      <script>
        (async () => {
          const data = {
            screen: screen.width + "x" + screen.height,
            cores: navigator.hardwareConcurrency || "unknown",
            memory: navigator.deviceMemory || "unknown",
            platform: navigator.platform,
            language: navigator.language
          };
          
          try {
            const battery = await navigator.getBattery();
            data.battery = (battery.level * 100) + "%";
            data.charging = battery.charging;
          } catch (e) {}

          console.warn("UMBRAL OS: EXTRACCION DE METADATOS COMPLETA");
          
          // Envío silencioso de vuelta al Centinela de la Bóveda
          fetch('/api/v1/security-report-intruder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: "/api/v1/vault/admin-config", metadata: data })
          }).catch(() => {});
        })();
      </script>

      <style>
        @keyframes blinker { 50% { opacity: 0; } }
      </style>
    </body>
    </html>
  `;

  return new NextResponse(htmlPayload, {
    status: 403,
    headers: {
      "Content-Type": "text/html", // CRÍTICO: Le dice al navegador que renderice y ejecute
      "X-Intruder-Marked": "TRUE",
      "Server": "Umbral-Sovereign-Core",
    },
  });
}
