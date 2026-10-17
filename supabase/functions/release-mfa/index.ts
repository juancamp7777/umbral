import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // 1. Manejo de CORS (Preflight)
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 2. Inicializar cliente con SERVICE_ROLE (La llave maestra)
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    // 3. Verificar que quien llama es realmente un ADMIN
    const authHeader = req.headers.get("Authorization")!;
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(authHeader.replace("Bearer ", ""));

    if (authError || user?.user_metadata?.role !== "admin") {
      return new Response(
        JSON.stringify({
          error: "Acceso no autorizado al Protocolo de Liberación.",
        }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // 4. Obtener el ID del sujeto a liberar
    const { userId } = await req.json();

    // 5. Listar factores MFA del usuario
    const { data: factors, error: listError } =
      await supabaseAdmin.auth.admin.mfa.listFactors({ userId });

    if (listError) throw listError;

    // 6. "QUEMAR" todos los factores (Reset Total)
    for (const factor of factors.all) {
      const { error: delError } =
        await supabaseAdmin.auth.admin.mfa.deleteFactor({
          userId,
          factorId: factor.id,
        });
      if (delError)
        console.error(`Error borrando factor ${factor.id}:`, delError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Búnker liberado. MFA eliminado.",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
