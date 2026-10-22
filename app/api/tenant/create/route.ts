import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isBrandLogoUrl } from "@/lib/brand-logo";

// 🏷️ WHITE-LABEL — alta de tenant para un creador (server-side, service-role).
// Crea el "Umbral propio" del creador: slug (subdominio), marca y colores.
// El tenant nace en plan 'free'; se activa a 'whitelabel' al pagar (webhook).

const RESERVED = new Set([
  "umbral", "www", "api", "admin", "app", "mail", "smtp", "ftp", "blog", "dev",
  "staging", "test", "dashboard", "login", "register", "signup", "predator",
  "explore", "home", "membership", "creator", "support", "pricing", "terms",
  "privacy", "vault", "governance", "market", "assets", "static", "cdn", "status",
]);

export async function POST(req: NextRequest) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const supabase = createClient(url, serviceKey);

    // Identidad del creador
    const authHeader = req.headers.get("Authorization");
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") || "",
    );
    if (authError || !user) {
      return NextResponse.json({ error: "NO_AUTENTICADO" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    let { name, slug, brand_primary, brand_accent, logo_url } = body;

    // Normalizar + validar slug
    slug = String(slug || "").trim().toLowerCase();
    if (!/^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$/.test(slug)) {
      return NextResponse.json(
        { error: "SLUG_INVALIDO", detail: "3–30 caracteres: letras, números y guiones (sin empezar/terminar en guion)." },
        { status: 400 },
      );
    }
    if (RESERVED.has(slug)) {
      return NextResponse.json({ error: "SLUG_RESERVADO" }, { status: 400 });
    }

    // ¿Ya existe ese slug?
    const { data: taken } = await supabase.from("tenants").select("id").eq("slug", slug).maybeSingle();
    if (taken) {
      return NextResponse.json({ error: "SLUG_OCUPADO" }, { status: 409 });
    }

    // ¿El creador ya tiene un tenant? (1 por creador en v1)
    const { data: existing } = await supabase.from("tenants").select("id, slug").eq("owner_id", user.id).maybeSingle();
    if (existing) {
      return NextResponse.json(
        { error: "YA_TIENES_TENANT", id: existing.id, slug: existing.slug },
        { status: 409 },
      );
    }

    const hex = (v: string, def: string) => (/^#?[0-9a-fA-F]{6}$/.test(String(v || "")) ? (String(v).startsWith("#") ? v : "#" + v) : def);

    const { data: created, error: insErr } = await supabase
      .from("tenants")
      .insert({
        owner_id: user.id,
        slug,
        name: String(name || "Mi Umbral").slice(0, 60),
        brand_primary: hex(brand_primary, "#9333ea"),
        brand_accent: hex(brand_accent, "#10b981"),
        logo_url: isBrandLogoUrl(logo_url) ? String(logo_url) : null,
        status: "active",
        plan: "free",
      })
      .select("id, slug")
      .single();

    if (insErr) {
      return NextResponse.json({ error: "FALLO_CREACION", detail: insErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, id: created.id, slug: created.slug });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
