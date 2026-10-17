import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// ID DE AUTORIDAD CENTRAL (MODO DIOS)
const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // Llave maestra de infraestructura
);

export async function DELETE(req: NextRequest) {
  try {
    const { communityId, userId } = await req.json();

    // 1. VALIDACIÓN DE CREDENCIALES
    if (!communityId || !userId) {
      return NextResponse.json({ error: "Faltan credenciales de nodo" }, { status: 400 });
    }

    // 2. VERIFICACIÓN DE SOBERANÍA
    // Consultamos quién es el dueño real de este nodo antes de proceder
    const { data: community, error: fetchError } = await supabaseAdmin
      .from("communities")
      .select("owner_id")
      .eq("id", communityId)
      .single();

    if (fetchError || !community) {
      return NextResponse.json({ error: "Nodo de comunidad no detectado" }, { status: 404 });
    }

    const isOwner = community.owner_id === userId;
    const isGodMode = userId === ADMIN_ID;

    // 🛡️ BLOQUEO DE INFILTRADOS
    if (!isOwner && !isGodMode) {
      return NextResponse.json(
        { error: "VIOLACIÓN DE SEGURIDAD: No tienes autoridad para disolver esta red" },
        { status: 403 }
      );
    }

    // 3. EJECUCIÓN DE EXTERMINIO (Safe Delete)
    const { error: deleteError } = await supabaseAdmin
      .from("communities")
      .delete()
      .eq("id", communityId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ 
      success: true, 
      message: isGodMode ? "NODO DISUELTO POR AUTORIDAD SUPREMA" : "SINCRO: Comunidad eliminada por el creador" 
    });

  } catch (error: any) {
    console.error("🔥 FALLO CRÍTICO EN DISOLUCIÓN:", error.message);
    return NextResponse.json({ error: "Fallo en la integridad del búnker" }, { status: 500 });
  }
}
