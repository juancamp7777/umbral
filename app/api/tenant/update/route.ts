import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// 🏷️ WHITE-LABEL — editar la marca del tenant (el dueño puede cambiarla cuando quiera).
// Edita nombre, colores, logo y núcleo on/off. NO cambia el slug (el dominio es estable).

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const authHeader = req.headers.get("Authorization");
    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader?.replace("Bearer ", "") || "");
    if (authError || !user) return NextResponse.json({ error: "NO_AUTENTICADO" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { name, brand_primary, brand_accent, logo_url, nucleo_enabled } = body;

    // El tenant del creador (solo puede editar el suyo)
    const { data: tenant } = await supabase.from("tenants").select("id").eq("owner_id", user.id).maybeSingle();
    if (!tenant) return NextResponse.json({ error: "SIN_TENANT" }, { status: 404 });

    const hex = (v: any) => (/^#?[0-9a-fA-F]{6}$/.test(String(v || "")) ? (String(v).startsWith("#") ? v : "#" + v) : null);

    const patch: any = {};
    if (typeof name === "string" && name.trim()) patch.name = name.trim().slice(0, 60);
    const p = hex(brand_primary); if (p) patch.brand_primary = p;
    const a = hex(brand_accent); if (a) patch.brand_accent = a;
    if (typeof logo_url === "string") patch.logo_url = logo_url.trim() ? logo_url.trim().slice(0, 500) : null;
    if (typeof nucleo_enabled === "boolean") patch.nucleo_enabled = nucleo_enabled;

    if (Object.keys(patch).length === 0) return NextResponse.json({ error: "NADA_QUE_CAMBIAR" }, { status: 400 });

    const { data: updated, error: upErr } = await supabase
      .from("tenants").update(patch).eq("id", tenant.id).select("*").single();
    if (upErr) return NextResponse.json({ error: "FALLO_UPDATE", detail: upErr.message }, { status: 500 });

    return NextResponse.json({ ok: true, tenant: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
