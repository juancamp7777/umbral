import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sanitizeInput } from "@/lib/security-sanitizer";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(request: Request) {
  try {
    const { user_id, title, description, code_snippet } = await request.json();
    const ip = request.headers.get("x-forwarded-for") || "unknown";

    // 🛡️ 1. VALIDACIÓN DE IDENTIDAD REAL
    const authHeader = request.headers.get("Authorization");
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") || ""
    );

    // Si no hay sesión o el ID no coincide, abortamos antes de procesar nada
    if (authError || !user || user.id !== user_id) {
      return new NextResponse(JSON.stringify({ error: "IDENTIDAD NO SINCRONIZADA" }), { status: 401 });
    }

    // 🕵️ 2. PASO DE CONTRAINTELIGENCIA (Triple validación)
    const titleCheck = sanitizeInput(title);
    const descCheck = sanitizeInput(description);
    const codeCheck = sanitizeInput(code_snippet);

    // 🚩 DETECCIÓN DE AMENAZA: Activando Honeypot
    if (titleCheck.threat || descCheck.threat || codeCheck.threat) {
      await supabaseAdmin.from("security_honeypot").insert({
        attacker_ip: ip,
        attempted_path: "/api/v1/dev-suggestions",
        threat_level: "INJECTION_ATTEMPT",
        attacker_metadata: { user_id: user.id, title, description, code_snippet },
        intercepted_at: new Date().toISOString()
      });

      return new NextResponse(JSON.stringify({ error: "Security Violation: Threat Detected" }), {
        status: 403,
      });
    }

    // 🟢 3. TODO LIMPIO: Inserción en el Feed de Desarrolladores
    const { data, error } = await supabaseAdmin
      .from("dev_suggestions")
      .insert({
        user_id: user.id,
        title: titleCheck.clean,
        description: descCheck.clean,
        code_snippet: codeCheck.clean, 
      })
      .select();

    if (error) throw error;
    
    // Mantenemos tu estética de respuesta original
    return new NextResponse(JSON.stringify(data), { status: 200 });

  } catch (err: any) {
    console.error("🔥 FALLO EN EL SISTEMA DE CONTRAOFENSIVA:", err.message);
    return new NextResponse(JSON.stringify({ error: "Internal Error in Defense System" }), {
      status: 500,
    });
  }
}
