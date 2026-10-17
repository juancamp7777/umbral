import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { metadata } = body;
    
    // 🛡️ 1. DETECCIÓN DE IP REAL (No confiamos en el JSON)
    const ip = request.headers.get("x-forwarded-for")?.split(',')[0].trim() || "unknown";

    if (!metadata) return new NextResponse("Missing Metadata", { status: 400 });

    // 🛡️ 2. BÚSQUEDA QUIRÚRGICA DEL ÚLTIMO REGISTRO
    // Buscamos el ID del ataque más reciente de ESTA IP para no sobrescribir todo el historial
    const { data: latestRecord, error: fetchError } = await supabaseAdmin
      .from("security_honeypot")
      .select("id")
      .eq("attacker_ip", ip)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (fetchError || !latestRecord) {
      // Si no hay registro previo, lo creamos de cero (Silent Recovery)
      await supabaseAdmin.from("security_honeypot").insert({
        attacker_ip: ip,
        attempted_path: "/api/v1/vault/report-intruder-direct",
        threat_level: "SUSPICIOUS",
        attacker_metadata: { ...metadata, note: "Direct report without honeypot trigger" }
      });
    } else {
      // 🛡️ 3. ACTUALIZACIÓN ATÓMICA
      // Actualizamos SOLO el registro que acabamos de encontrar por su ID único
      const { error: updateError } = await supabaseAdmin
        .from("security_honeypot")
        .update({ 
          attacker_metadata: { 
            ...metadata, 
            captured_at: new Date().toISOString(),
            status: "FINGERPRINTED" 
          } 
        })
        .eq("id", latestRecord.id);

      if (updateError) throw updateError;
    }

    // Estética de respuesta intacta
    return new NextResponse(JSON.stringify({ status: "received", sync: true }), {
      status: 200,
    });

  } catch (err: any) {
    console.error("🚨 FALLO EN RECOLECCIÓN FORENSE:", err.message);
    // Devolvemos 200 aunque falle para que el hacker crea que tuvo éxito y deje de intentar
    return new NextResponse(JSON.stringify({ status: "received" }), { status: 200 });
  }
}
