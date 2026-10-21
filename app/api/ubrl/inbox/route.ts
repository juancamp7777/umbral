import { NextResponse } from "next/server";
import { serviceSupabase, userFromRequest } from "@/lib/live-server";
import { agentScope } from "@/lib/ubrl";

export const dynamic = "force-dynamic";

/** Bandeja de conversaciones: el admin ve el soporte de Umbral y todo; cada creador, las de sus comunidades. */
export async function GET(req: Request) {
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return NextResponse.json({ error: "NO_SESSION" }, { status: 401 });
  const { isAdmin, communityIds } = await agentScope(admin, user);
  if (!isAdmin && communityIds.length === 0) return NextResponse.json({ threads: [], isAdmin, communities: [] });

  let q = admin
    .from("ubrl_threads")
    .select("id, community_id, visitor_name, status, needs_human, unread_for_agent, last_message_at, created_at, handoff_reason")
    .neq("status", "closed")
    .order("needs_human", { ascending: false })
    .order("last_message_at", { ascending: false })
    .limit(100);
  if (!isAdmin) q = q.in("community_id", communityIds);
  const { data: threads } = await q;

  const ids = Array.from(new Set((threads || []).map((t: any) => t.community_id).filter(Boolean)));
  const { data: comms } = ids.length ? await admin.from("communities").select("id, title").in("id", ids) : { data: [] as any[] };
  const names = new Map((comms || []).map((c: any) => [c.id, c.title]));

  // Último mensaje de cada conversación (vista previa)
  const list = await Promise.all(
    (threads || []).map(async (t: any) => {
      const { data: last } = await admin
        .from("ubrl_messages")
        .select("sender, body, created_at")
        .eq("thread_id", t.id)
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();
      return { ...t, community_title: t.community_id ? names.get(t.community_id) || "" : null, last };
    }),
  );
  return NextResponse.json({ threads: list, isAdmin });
}
