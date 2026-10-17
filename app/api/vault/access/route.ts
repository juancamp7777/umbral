import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// 📡 Cliente con Service Role (Acceso total interno)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: NextRequest) {
  // Capturamos las coordenadas del recurso y la llave del usuario
  const resourceId = req.nextUrl.searchParams.get("resourceId");
  const token = req.nextUrl.searchParams.get("t"); // El token temporal que nos enviará el frontend

  if (!resourceId || !token) {
    // Si no hay llave, lo devolvemos al hub
    return NextResponse.redirect(new URL("/member/dashboard?error=Acceso_Denegado", req.url));
  }

  try {
    // 🛡️ CÁMARA 1: VALIDACIÓN DE IDENTIDAD CRIPTOGRÁFICA
    // Verificamos que el token de sesión sea real y no inventado
    const supabaseAuth = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);

    if (authError || !user) throw new Error("Firma de sesión inválida");

    // 🛡️ CÁMARA 2: VALIDACIÓN DE PROPIEDAD (¿Realmente pagó por esto?)
    // Buscamos en 'unlocked_resources' si este usuario tiene este archivo desbloqueado
    const { data: hasAccess } = await supabaseAdmin
      .from("unlocked_resources")
      .select("id")
      .eq("user_id", user.id)
      .eq("resource_id", resourceId)
      .maybeSingle();

    if (!hasAccess) {
      // 🚨 Protocolo de Intrusión: Fichamos al usuario
      console.warn(`🚨 [BRECHA EVITADA]: Usuario ${user.id} intentó acceder al recurso ${resourceId} sin pagar.`);
      await supabaseAdmin.from("security_logs").insert({
        type: "VAULT_ACCESS_DENIED",
        user_id: user.id,
        details: `Intento de acceso a recurso bloqueado: ${resourceId}`
      });
      return NextResponse.redirect(new URL("/member/dashboard?error=Brecha_De_Seguridad", req.url));
    }

    // 🚀 EXTRACCIÓN DEL ACTIVO DIGITAL
    const { data: resource } = await supabaseAdmin
      .from("community_resources")
      .select("file_url, file_type")
      .eq("id", resourceId)
      .single();

    if (!resource) throw new Error("Recurso destruido o inexistente");

    // 🚪 ABRIMOS LA PUERTA (Redirección 307 Temporal)
    // El navegador es enviado al archivo real. Como es un 307, la URL final NUNCA se indexa en Google
    // y el código fuente original de tu Bóveda nunca expone el link real de Supabase o Vimeo.
    return NextResponse.redirect(resource.file_url, 307);

  } catch (error: any) {
    console.error("❌ [FALLO_EN_TUNEL]:", error.message);
    return NextResponse.redirect(new URL("/member/dashboard?error=Error_Interno", req.url));
  }
}