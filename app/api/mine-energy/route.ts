import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // Autoridad total para inyectar energía
);

export async function POST(req: Request) {
  try {
    const { userId, minutes, communityId } = await req.json();

    // 🛡️ 1. VALIDACIÓN DE IDENTIDAD (Evita suplantación de nodos)
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") || ""
    );

    if (authError || !user || user.id !== userId) {
      return NextResponse.json({ error: "VIOLACIÓN DE PROTOCOLO: Identidad no verificada" }, { status: 401 });
    }

    // 🛡️ 2. PROTECCIÓN CONTRA VALORES ABSURDOS
    if (minutes <= 0 || minutes > 480) { // Límite de 8h por sesión para evitar bots
      return NextResponse.json({ error: "PARÁMETROS FUERA DE RANGO" }, { status: 400 });
    }

    // 🧬 3. LÓGICA DE MINERÍA CALIBRADA
    let baseEnergy = Math.floor(minutes * 1.6);
    const isElite = minutes >= 180;
    if (isElite) baseEnergy = Math.floor(baseEnergy * 1.5);

    // ☢️ 4. EJECUCIÓN ATÓMICA (Incrimento + Registro de Log)
    // Usamos el RPC para el incremento
    const { error: rpcError } = await supabaseAdmin.rpc("increment_energy", {
      user_id: userId,
      amount: baseEnergy,
    });

    if (rpcError) throw rpcError;

    // 📝 5. REGISTRO EN EL LIBRO MAYOR (Audit Trail)
    await supabaseAdmin.from("energy_logs").insert({
      user_id: userId,
      community_id: communityId,
      amount: baseEnergy,
      reason: `Minería Deep Work: ${minutes} min [Bono Elite: ${isElite ? 'SÍ' : 'NO'}]`,
      metadata: { session_minutes: minutes, multiplier: isElite ? 1.5 : 1.0 }
    });

    return NextResponse.json({
      mined: baseEnergy,
      status: "CERTIFIED_PURITY",
      multiplier: isElite ? "1.5x" : "1.0x",
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error("🔥 FALLO EN EL REACTOR DE ENERGÍA:", error.message);
    return NextResponse.json({ error: "Fallo en la sincronía de energía." }, { status: 500 });
  }
}
