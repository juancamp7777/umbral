import { NextRequest, NextResponse } from "next/server";
import { isUuid, rateLimited, serviceSupabase, userFromRequest } from "@/lib/live-server";

/**
 * 🔐 Abrir un recurso de la Bóveda.
 * El enlace real (file_url) ya no viaja al navegador con la lista: solo se entrega aquí, después
 * de comprobar en el servidor que esta persona puede verlo:
 *  - es la dueña de la comunidad o admin,
 *  - el recurso es gratis (sin energía y sin precio),
 *  - lo desbloqueó con energía, o
 *  - lo compró con dinero.
 * La sesión viaja en la cabecera Authorization (antes iba en la URL).
 */
const ADMIN_EMAIL = "juancampos77774444@gmail.com";

export async function POST(req: NextRequest) {
  const supabase = serviceSupabase();
  const user = await userFromRequest(req, supabase);
  if (!user) return NextResponse.json({ error: "SIN_SESION" }, { status: 401 });
  if (rateLimited(`vault:${user.id}`, 30, 60_000)) {
    return NextResponse.json({ error: "DEMASIADAS_SOLICITUDES" }, { status: 429 });
  }

  let body: any = {};
  try {
    body = await req.json();
  } catch {}
  const resourceId = body?.resourceId;
  if (!isUuid(resourceId)) return NextResponse.json({ error: "RECURSO_INVALIDO" }, { status: 400 });

  const { data: resource } = await supabase
    .from("community_resources")
    .select("id, community_id, file_url, energy_required")
    .eq("id", resourceId)
    .maybeSingle();
  if (!resource?.file_url) return NextResponse.json({ error: "NO_EXISTE" }, { status: 404 });

  const [{ data: comm }, { data: prof }, { data: product }, { data: unlock }, { data: bought }, { data: legacy }] =
    await Promise.all([
      supabase.from("communities").select("owner_id").eq("id", resource.community_id).maybeSingle(),
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase.from("community_products").select("price").eq("id", resource.id).maybeSingle(),
      supabase.from("unlocked_resources").select("id").eq("user_id", user.id).eq("resource_id", resource.id).limit(1),
      supabase.from("purchases_products").select("id").eq("user_id", user.id).eq("product_id", resource.id).eq("status", "active").limit(1),
      supabase.from("purchases").select("id").eq("user_id", user.id).eq("product_id", resource.id).in("status", ["completed", "active"]).limit(1),
    ]);

  const isOwner = !!comm && comm.owner_id === user.id;
  const isAdmin = prof?.role === "admin" || (user.email || "").toLowerCase() === ADMIN_EMAIL;
  const isFree = Number(resource.energy_required || 0) <= 0 && Number(product?.price || 0) <= 0;
  const hasUnlock = !!unlock?.length || !!bought?.length || !!legacy?.length;

  if (!(isOwner || isAdmin || isFree || hasUnlock)) {
    return NextResponse.json({ error: "SIN_ACCESO" }, { status: 403 });
  }

  const url = String(resource.file_url);
  if (!/^https?:\/\//i.test(url)) return NextResponse.json({ error: "ENLACE_INVALIDO" }, { status: 422 });
  return NextResponse.json({ url }, { headers: { "Cache-Control": "no-store" } });
}

/** El acceso viejo (con la sesión en la URL) ya no se usa: se manda a la Bóveda. */
export async function GET(req: NextRequest) {
  return NextResponse.redirect(new URL("/boveda-personal", req.url));
}
