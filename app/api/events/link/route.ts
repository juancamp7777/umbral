import { NextRequest, NextResponse } from "next/server";
import { isUuid, rateLimited, serviceSupabase, userFromRequest } from "@/lib/live-server";
import { FREEMIUM_COMMUNITIES } from "@/lib/config";

/**
 * 🔗 Enlace de un evento (Zoom/Meet o video subido). Ya no viaja con la lista de eventos: solo
 * se entrega aquí a quien puede verlo:
 *  - la dueña de la comunidad o admin,
 *  - si es gratis: cualquier persona con sesión (comunidades gratis) y con la energía que pide,
 *  - si tiene precio: quien lo compró.
 * Las clases en vivo y las grabaciones de Umbral no usan esto (tienen su propia revisión).
 */
const ADMIN_EMAIL = "juancampos77774444@gmail.com";

export async function POST(req: NextRequest) {
  const supabase = serviceSupabase();
  const user = await userFromRequest(req, supabase);
  if (!user) return NextResponse.json({ error: "SIN_SESION" }, { status: 401 });
  if (rateLimited(`evlink:${user.id}`, 30, 60_000)) {
    return NextResponse.json({ error: "DEMASIADAS_SOLICITUDES" }, { status: 429 });
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {}
  const eventId = body?.eventId;
  if (!isUuid(eventId)) return NextResponse.json({ error: "EVENTO_INVALIDO" }, { status: 400 });

  const { data: ev } = await supabase
    .from("community_events")
    .select("id, community_id, meeting_link, link_kind, energy_required")
    .eq("id", eventId)
    .maybeSingle();
  if (!ev) return NextResponse.json({ error: "NO_EXISTE" }, { status: 404 });
  if (ev.link_kind !== "external" && ev.link_kind !== "video") {
    return NextResponse.json({ error: "SIN_ENLACE" }, { status: 404 });
  }

  const [{ data: comm }, { data: prof }, { data: product }, { data: bought }, { data: vault }] = await Promise.all([
    supabase.from("communities").select("owner_id").eq("id", ev.community_id).maybeSingle(),
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase.from("community_products").select("price").eq("id", ev.id).maybeSingle(),
    supabase.from("purchases_products").select("id").eq("user_id", user.id).eq("product_id", ev.id).eq("status", "active").limit(1),
    supabase.from("vault").select("energy").eq("user_id", user.id).maybeSingle(),
  ]);

  const isOwner = !!comm && comm.owner_id === user.id;
  const isAdmin = prof?.role === "admin" || (user.email || "").toLowerCase() === ADMIN_EMAIL;
  const price = Number(product?.price || 0);
  const hasBought = !!bought?.length;
  const hasEnergy = Number(vault?.energy || 0) >= Number(ev.energy_required || 0);

  let allowed = isOwner || isAdmin;
  if (!allowed) {
    if (price > 0) allowed = hasBought;
    else allowed = FREEMIUM_COMMUNITIES && hasEnergy;
  }
  if (!allowed) return NextResponse.json({ error: "SIN_ACCESO" }, { status: 403 });

  const url = String(ev.meeting_link || "").trim();
  if (!/^https?:\/\//i.test(url)) return NextResponse.json({ error: "ENLACE_INVALIDO" }, { status: 422 });
  return NextResponse.json({ url, kind: ev.link_kind }, { headers: { "Cache-Control": "no-store" } });
}
