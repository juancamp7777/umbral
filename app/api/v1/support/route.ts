import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sanitizeInput } from "@/lib/security-sanitizer";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const ip = request.headers.get("x-forwarded-for")?.split(',')[0].trim() || "unknown";

    // 🛡️ 1. VALIDACIÓN DE IDENTIDAD SOBERANA (Anti-Spoofing)
    const authHeader = request.headers.get("Authorization");
    const supabaseAuth = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(
      authHeader?.replace("Bearer ", "") || ""
    );

    // Bloqueamos si no hay sesión o si intentan enviar un ticket a nombre de otro
    if (authError || !user || user.id !== body.user_id) {
      return new NextResponse(JSON.stringify({ error: "IDENTIDAD NO VERIFICADA" }), { status: 401 });
    }

    // 🛡️ 2. GUILLOTINA DE CARACTERES (Prevención de Buffer Overflow)
    // Cortamos el asunto a 150 caracteres y el mensaje a 3000. 
    const subjectRaw = String(body.subject || "").substring(0, 150);
    const messageRaw = String(body.message || "").substring(0, 3000);

    // 🕵️ 3. PASO DE CONTRAINTELIGENCIA
    const subjectCheck = sanitizeInput(subjectRaw);
    const messageCheck = sanitizeInput(messageRaw);

    if (subjectCheck.threat || messageCheck.threat) {
      // REGISTRO EN HONEYPOT (Ahora con la identidad real del atacante)
      await supabaseAdmin.from("security_honeypot").insert({
        attacker_ip: ip,
        attempted_path: "/api/v1/support",
        threat_level: "INJECTION_ATTEMPT",
        attacker_metadata: { 
          real_user_id: user.id, 
          subject: subjectRaw, 
          message: messageRaw 
        },
      });

      return new NextResponse(JSON.stringify({ error: "Security Violation: Threat Intercepted" }), {
        status: 403,
      });
    }

    // 🟢 4. TODO LIMPIO: Insertamos en la tabla de tickets con autoridad verificada
    const { error } = await supabaseAdmin.from("support_tickets").insert({
      user_id: user.id, // Usamos la ID validada por el token, no la del JSON
      subject: subjectCheck.clean,
      message: messageCheck.clean,
    });

    if (error) throw error;

    return new NextResponse(JSON.stringify({ status: "success" }), {
      status: 200,
    });
  } catch (err: any) {
    console.error("🔥 FALLO EN EL MÓDULO DE SOPORTE:", err.message);
    return new NextResponse(
      JSON.stringify({ error: "Fallo en la comunicación con el Búnker" }),
      { status: 500 },
    );
  }
}
