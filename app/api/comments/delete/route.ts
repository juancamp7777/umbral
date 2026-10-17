import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Cliente con Service Role (solo servidor). La identidad NUNCA se toma del body:
// se deriva del token verificado del usuario.
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const SUPERADMIN_EMAIL = "juancampos77774444@gmail.com";

export async function DELETE(req: NextRequest) {
  try {
    const { commentId } = await req.json();

    if (!commentId) {
      return NextResponse.json({ error: "Falta el identificador del comentario" }, { status: 400 });
    }

    // 1. IDENTIDAD VERIFICADA: el usuario se obtiene del token, no del cuerpo del request.
    const token = req.headers.get("Authorization")?.replace("Bearer ", "") || "";
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // 2. ¿Quién es el autor del comentario?
    const { data: comment, error: fetchError } = await supabaseAdmin
      .from("comments")
      .select("author_id")
      .eq("id", commentId)
      .single();

    if (fetchError || !comment) {
      return NextResponse.json({ error: "Comentario no encontrado" }, { status: 404 });
    }

    // 3. AUTORIZACIÓN: autor, o admin real (profiles.role / email superadmin). Sin god-mode quemado.
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const isOwner = comment.author_id === user.id;
    const isAdmin = profile?.role === "admin" || user.email === SUPERADMIN_EMAIL;

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "No tienes autoridad sobre este comentario" },
        { status: 403 }
      );
    }

    const { error: deleteError } = await supabaseAdmin
      .from("comments")
      .delete()
      .eq("id", commentId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error en comments/delete:", error.message);
    return NextResponse.json({ error: "Error al eliminar el comentario" }, { status: 500 });
  }
}
