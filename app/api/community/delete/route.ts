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
    const { communityId } = await req.json();

    if (!communityId) {
      return NextResponse.json({ error: "Falta el identificador de la comunidad" }, { status: 400 });
    }

    // 1. IDENTIDAD VERIFICADA: el usuario se obtiene del token, no del cuerpo del request.
    const token = req.headers.get("Authorization")?.replace("Bearer ", "") || "";
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // 2. ¿Quién es el dueño de la comunidad?
    const { data: community, error: fetchError } = await supabaseAdmin
      .from("communities")
      .select("owner_id")
      .eq("id", communityId)
      .single();

    if (fetchError || !community) {
      return NextResponse.json({ error: "Comunidad no encontrada" }, { status: 404 });
    }

    // 3. AUTORIZACIÓN: dueño, o admin real (profiles.role / email superadmin). Sin god-mode quemado.
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const isOwner = community.owner_id === user.id;
    const isAdmin = profile?.role === "admin" || user.email === SUPERADMIN_EMAIL;

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "No tienes autoridad para eliminar esta comunidad" },
        { status: 403 }
      );
    }

    const { error: deleteError } = await supabaseAdmin
      .from("communities")
      .delete()
      .eq("id", communityId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error en community/delete:", error.message);
    return NextResponse.json({ error: "Error al eliminar la comunidad" }, { status: 500 });
  }
}
