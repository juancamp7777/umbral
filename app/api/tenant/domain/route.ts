import { NextResponse } from "next/server";
import { serviceSupabase, userFromRequest, rateLimited } from "@/lib/live-server";
import { provisionTenantDomain } from "@/lib/subdomain";
import { isTenantLive } from "@/lib/tenant-constants";

export const dynamic = "force-dynamic";

/** El dueño de una marca pagada pide (o reintenta) crear su subdominio. */
export async function POST(req: Request) {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return NextResponse.json({ error: "NO_SESSION" }, { status: 401 });
  if (rateLimited(`tenant-domain:${user.id}`, 5, 10 * 60_000)) return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
  const { data: t } = await admin.from("tenants").select("id, status, plan, plan_expires_at").eq("owner_id", user.id).neq("plan", "master").maybeSingle();
  if (!t) return NextResponse.json({ error: "NO_TENANT" }, { status: 404 });
  if (!isTenantLive(t as any)) return NextResponse.json({ error: "NOT_PAID" }, { status: 402 });
  const r = await provisionTenantDomain(admin, t.id);
  const { data: fresh } = await admin.from("tenants").select("*").eq("id", t.id).single();
  return NextResponse.json({ status: r.status, tenant: fresh });
}
