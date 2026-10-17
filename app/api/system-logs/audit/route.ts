import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

// ID DE AUTORIDAD CENTRAL (Tu clave de acceso maestro)
const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";

// Usamos el cliente administrativo para asegurar lectura total de logs
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: Request) {
  try {
    // 🛡️ 1. ESCÁNER DE IDENTIDAD
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") || ""
    );

    // 🛡️ 2. FILTRO DE RANGO (Solo tú puedes entrar aquí)
    if (authError || !user || user.id !== ADMIN_ID) {
      return NextResponse.json(
        { error: "VIOLACIÓN DE PROTOCOLO: Acceso denegado al historial de auditoría" },
        { status: 403 }
      );
    }

    // 👁️ 3. EXTRACCIÓN DE TELEMETRÍA (Lógica original intacta)
    const { data: logs, error } = await supabaseAdmin
      .from("system_audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    // Retornamos exactamente lo que tu frontend espera (Estética preservada)
    return NextResponse.json(logs);

  } catch (err: any) {
    console.error("🚨 FALLO EN EL NÚCLEO DE AUDITORÍA:", err.message);
    return NextResponse.json(
      { error: "Fallo en la sincronía de telemetría" },
      { status: 500 },
    );
  }
}
