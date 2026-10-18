import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // Privilegios de Amo para inyectar capital
);

export async function GET(req: Request) {
  // 🛡️ VALIDACIÓN DE AUTORIDAD CRON
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    // 🚫 RETIRADO: el bono de $100 por "miembros" es farmeable bajo freemium (miembros gratis).
    // Las recompensas ahora son GANA-GANA, atadas a ventas REALES y procesadas en el webhook:
    //   • Comisión por volumen (5% → 4% → 3% según lo que el creador ya generó).
    //   • Regalo de bienvenida: 50 créditos de energía en la primera venta real.
    return NextResponse.json({
      success: true,
      message: "Recompensas por volumen activas; bono por miembros retirado (freemium-safe).",
    });

    // --- código legacy (inalcanzable, conservado como referencia) ---
    // 1. OBTENER TODAS LAS COMUNIDADES ACTIVAS
    const { data: communities } = await supabaseAdmin
      .from("communities")
      .select("id, owner_id, slug");

    for (const comm of communities || []) {
      // 2. FILTRO DE SOBERANÍA: Contar solo suscriptores activos que pagan >= $30 USD
      const { count, error: countError } = await supabaseAdmin
        .from("purchases")
        .select("*", { count: "exact", head: true })
        .eq("community_id", comm.id)
        .eq("status", "active")
        .gte("price", 30.0); // 👈 Aquí estaba el error, ahora está conectado correctamente

      if (countError || !count || count < 100) continue;

      // 3. CALCULAR HITO ACTUAL (Múltiplos de 100)
      const currentMilestone = Math.floor(count / 100) * 100;

      // 4. VERIFICAR SI YA SE PAGÓ ESTE HITO EN EL REGISTRO ETERNO
      const { data: alreadyPaid } = await supabaseAdmin
        .from("creator_rewards_log")
        .select("id")
        .eq("community_id", comm.id)
        .eq("milestone_count", currentMilestone)
        .maybeSingle();

      if (!alreadyPaid) {
        // 💰 5. PROTOCOLO DE INYECCIÓN: Bono de $100 USD
        await supabaseAdmin.rpc("increment_creator_balance", {
          creator_id_input: comm.owner_id,
          amount_input: 100.0,
        });

        // 6. REGISTRAR EL ÉXITO PARA EVITAR DUPLICIDAD
        await supabaseAdmin.from("creator_rewards_log").insert({
          creator_id: comm.owner_id,
          community_id: comm.id,
          milestone_count: currentMilestone,
          amount_paid: 100.0,
        });

        console.log(
          `✅ RECOMPENSA ENTREGADA: ${comm.slug} alcanzó ${currentMilestone} subs calificados.`,
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: "Protocolo de Recompensas Sincronizado",
    });
  } catch (error: any) {
    console.error("❌ FALLO EN LA TRANSMISIÓN CRON:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
