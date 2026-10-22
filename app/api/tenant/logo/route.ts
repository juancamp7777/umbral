import { NextResponse } from "next/server";
import { serviceSupabase, userFromRequest, rateLimited } from "@/lib/live-server";
import { parseLogo } from "@/lib/brand-logo";

export const dynamic = "force-dynamic";

/** Sube (POST) o quita (DELETE) el logo de la marca blanca del usuario. */
export async function POST(req: Request) {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return NextResponse.json({ error: "NO_SESSION" }, { status: 401 });
  if (rateLimited(`tenant-logo:${user.id}`, 10, 10 * 60_000)) return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
  const { data: tenant } = await admin.from("tenants").select("id, logo_url").eq("owner_id", user.id).neq("plan", "master").maybeSingle();
  if (!tenant) return NextResponse.json({ error: "NO_TENANT" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const parsed = parseLogo(body?.data);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { file } = parsed;

  const path = `${tenant.id}/logo-${Date.now()}.${file.ext}`;
  const { error } = await admin.storage.from("tenant-brand").upload(path, file.bytes, { contentType: file.mime, upsert: false, cacheControl: "31536000" });
  if (error) return NextResponse.json({ error: "UPLOAD" }, { status: 500 });
  const { data: pub } = admin.storage.from("tenant-brand").getPublicUrl(path);

  const { data: updated } = await admin.from("tenants").update({ logo_url: pub.publicUrl }).eq("id", tenant.id).select("*").single();
  // El logo anterior se borra para no acumular archivos
  const prev = String(tenant.logo_url || "").split("/tenant-brand/")[1];
  if (prev && prev.startsWith(`${tenant.id}/`)) await admin.storage.from("tenant-brand").remove([prev]).catch(() => {});
  return NextResponse.json({ ok: true, tenant: updated });
}

export async function DELETE(req: Request) {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return NextResponse.json({ error: "NO_SESSION" }, { status: 401 });
  const { data: tenant } = await admin.from("tenants").select("id, logo_url").eq("owner_id", user.id).neq("plan", "master").maybeSingle();
  if (!tenant) return NextResponse.json({ error: "NO_TENANT" }, { status: 404 });
  const prev = String(tenant.logo_url || "").split("/tenant-brand/")[1];
  const { data: updated } = await admin.from("tenants").update({ logo_url: null }).eq("id", tenant.id).select("*").single();
  if (prev && prev.startsWith(`${tenant.id}/`)) await admin.storage.from("tenant-brand").remove([prev]).catch(() => {});
  return NextResponse.json({ ok: true, tenant: updated });
}
