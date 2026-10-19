import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ensureCommunityPlan } from "@/lib/paypal-plan";

const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";
const FREE_COMMUNITIES = 5; // a partir de la 6.ª se paga el "nodo extra" ($10)

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

/**
 * 🏗️ Fundar una comunidad: GRATIS para cualquier usuario con sesión (decisión de Juan).
 * - El servidor crea la comunidad, elige un enlace (slug) libre y convierte al usuario en creador.
 * - Las 5 primeras son gratis; desde la 6.ª se guarda como pendiente y se paga el nodo extra ($10).
 * - Si es premium, se crea su plan mensual de PayPal con el precio guardado.
 */
export async function POST(req: Request) {
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const { data: authData } = token ? await supabase.auth.getUser(token) : { data: { user: null } };
    const user = authData?.user;
    if (!user) return NextResponse.json({ ok: false, error: "NO_AUTORIZADO" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const title = String(body?.title || "").trim().slice(0, 80);
    const description = String(body?.description || "").trim().slice(0, 2000);
    const isPremium = body?.isPremium === true;
    const price = isPremium ? Math.round(Number(body?.price || 0) * 100) / 100 : 0;

    if (title.length < 3) return NextResponse.json({ ok: false, error: "NOMBRE_CORTO" }, { status: 400 });
    if (!description) return NextResponse.json({ ok: false, error: "FALTA_DESCRIPCION" }, { status: 400 });
    if (isPremium && !(price >= 1 && price <= 9999)) {
      return NextResponse.json({ ok: false, error: "PRECIO_INVALIDO" }, { status: 400 });
    }
    const base = slugify(title);
    if (base.length < 3) return NextResponse.json({ ok: false, error: "NOMBRE_INVALIDO" }, { status: 400 });

    // Enlace libre: guitarra, guitarra-2, guitarra-3…
    let slug = base;
    for (let i = 2; i < 50; i++) {
      const [{ data: taken }, { data: pendingTaken }] = await Promise.all([
        supabase.from("communities").select("id").eq("slug", slug).maybeSingle(),
        supabase.from("pending_communities").select("id").eq("slug", slug).maybeSingle(),
      ]);
      if (!taken && !pendingTaken) break;
      slug = `${base}-${i}`;
    }

    const { data: prof } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    const isAdmin = user.id === ADMIN_ID || prof?.role === "admin";
    const { count } = await supabase
      .from("communities")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id);

    // 6.ª comunidad en adelante: queda pendiente hasta pagar el nodo extra.
    if (!isAdmin && (count || 0) >= FREE_COMMUNITIES) {
      const { data: pending, error: pendingError } = await supabase
        .from("pending_communities")
        .insert({ user_id: user.id, title, slug, description, is_premium: isPremium, price })
        .select("id")
        .single();
      if (pendingError || !pending) return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
      return NextResponse.json({ ok: true, needsPayment: true, pendingId: pending.id, price: 10 });
    }

    const { data: community, error } = await supabase
      .from("communities")
      .insert({ title, slug, description, is_premium: isPremium, price, owner_id: user.id, status: "active" })
      .select("id, slug")
      .single();
    if (error || !community) {
      console.error("❌ Crear comunidad:", error?.message);
      return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
    }

    // Quien funda una comunidad es creador (accede a su panel). Los admins quedan como están.
    if (!isAdmin && prof?.role !== "creator") {
      await supabase.from("profiles").update({ role: "creator", is_creator: true }).eq("id", user.id);
    }

    let planWarning = false;
    if (isPremium) {
      const plan = await ensureCommunityPlan(supabase, community.id);
      if (!plan.ok) {
        console.error("⚠️ Comunidad creada pero el plan de PayPal falló:", plan.error);
        planWarning = true; // se reintenta solo cuando alguien vaya a suscribirse
      }
    }

    return NextResponse.json({ ok: true, slug: community.slug, id: community.id, planWarning });
  } catch (error: any) {
    console.error("❌ Crear comunidad:", error?.message);
    return NextResponse.json({ ok: false, error: "ERROR" }, { status: 500 });
  }
}
