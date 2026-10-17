import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// ID DE AUTORIDAD CENTRAL (MODO DIOS)
const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY! // Llave maestra protegida
);

export async function DELETE(req: NextRequest) {
  try {
    const { commentId, userId } = await req.json();

    // 1. VALIDACIÓN DE ENTRADA
    if (!commentId || !userId) {
      return NextResponse.json({ error: "Faltan credenciales de nodo" }, { status: 400 });
    }

    // 2. PROTOCOLO DE AUTORIDAD
    // Verificamos quién es el dueño del comentario antes de borrar
    // 🛡️ PROTOCOLO DE AUTORIDAD ACTUALIZADO SEGÚN ESCANEO
const { data: comment, error: fetchError } = await supabaseAdmin
  .from("comments")
  .select("author_id") // <--- Usamos 'author_id' que es el nombre real en tu tabla
  .eq("id", commentId)
  .single();

if (fetchError || !comment) {
  return NextResponse.json({ error: "Nodo no detectado en la red" }, { status: 404 });
}

const isOwner = comment.author_id === userId; // Sincronía con el cable de Supabase
    const isGodMode = userId === ADMIN_ID;

    // 🛡️ BLOQUEO DE INTRUSOS
    if (!isOwner && !isGodMode) {
      return NextResponse.json(
        { error: "VIOLACIÓN DE PROTOCOLO: No tienes autoridad sobre este nodo" },
        { status: 403 }
      );
    }

    // 3. EJECUCIÓN DE ELIMINACIÓN
    const { error: deleteError } = await supabaseAdmin
      .from("comments")
      .delete()
      .eq("id", commentId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ 
      success: true, 
      message: isGodMode ? "ELIMINACIÓN POR AUTORIDAD SUPREMA" : "NODO ELIMINADO POR EL DUEÑO" 
    });

  } catch (error: any) {
    console.error("🔥 FALLO EN EL PROTOCOLO DE EXTERMINIO:", error.message);
    return NextResponse.json({ error: "Fallo en la integridad del búnker" }, { status: 500 });
  }
}
