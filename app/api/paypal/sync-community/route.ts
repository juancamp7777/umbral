import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ensureCommunityPlan } from "@/lib/paypal-plan";

// Inicializar Supabase con Service Role para saltar el RLS y escribir el ID
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 🔁 Plan mensual de PayPal de una comunidad.
 * - Exige sesión. El precio y el nombre salen de la base de datos (nunca del navegador).
 * - Si la comunidad ya tiene plan, se devuelve ese (nadie puede pisarlo con otro precio).
 * - Solo el dueño (o un admin) puede pedir uno nuevo (force), p. ej. al cambiar el precio.
 */
export async function POST(req: NextRequest) {
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const { data: authData } = token ? await supabase.auth.getUser(token) : { data: { user: null } };
    const caller = authData?.user;
    if (!caller) return NextResponse.json({ error: "NO_AUTORIZADO" }, { status: 401 });

    const { communityId, force } = await req.json().catch(() => ({}));
    if (typeof communityId !== "string" || !UUID_RE.test(communityId)) {
      return NextResponse.json({ error: "COMUNIDAD_INVALIDA" }, { status: 400 });
    }

    const { data: comm } = await supabase.from("communities").select("owner_id").eq("id", communityId).maybeSingle();
    if (!comm) return NextResponse.json({ error: "COMUNIDAD_INEXISTENTE" }, { status: 404 });
    const { data: prof } = await supabase.from("profiles").select("role").eq("id", caller.id).maybeSingle();
    const isOwnerOrAdmin = comm.owner_id === caller.id || caller.id === ADMIN_ID || prof?.role === "admin";

    const result = await ensureCommunityPlan(supabase, communityId, { force: force === true && isOwnerOrAdmin });
    if (!result.ok) {
      const status = result.error === "COMUNIDAD_GRATIS" ? 400 : 502;
      return NextResponse.json({ error: result.error, details: result.details }, { status });
    }
    return NextResponse.json({ success: true, planId: result.planId });
  } catch (error: any) {
    console.error("❌ Plan de PayPal:", error?.message);
    return NextResponse.json({ error: error?.message || "ERROR" }, { status: 500 });
  }
}
