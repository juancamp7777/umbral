import { NextResponse } from "next/server";
import { serviceSupabase, userFromRequest, isUuid } from "@/lib/live-server";
import { agentCanSee, cleanText, MSG_COLS, withMedia } from "@/lib/ubrl";

export const dynamic = "force-dynamic";

/** Una conversación desde la bandeja: leer, responder, devolver al bot o cerrar. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!isUuid(body?.threadId)) return NextResponse.json({ error: "BAD" }, { status: 400 });
  const admin = serviceSupabase();
  const user = await userFromRequest(req, admin);
  if (!user) return NextResponse.json({ error: "NO_SESSION" }, { status: 401 });
  const { data: t } = await admin.from("ubrl_threads").select("*").eq("id", body.threadId).maybeSingle();
  if (!t || !(await agentCanSee(admin, user, t))) return NextResponse.json({ error: "NO_ACCESS" }, { status: 403 });

  const action = String(body?.action || "read");
  const now = new Date().toISOString();

  if (action === "reply") {
    const text = cleanText(body?.text);
    if (!text) return NextResponse.json({ error: "EMPTY" }, { status: 400 });
    await admin.from("ubrl_messages").insert({ thread_id: t.id, sender: "agent", body: text, agent_id: user.id });
    await admin.from("ubrl_threads").update({ status: "human", needs_human: false, unread_for_agent: 0, last_message_at: now }).eq("id", t.id);
  } else if (action === "to_bot") {
    await admin.from("ubrl_messages").insert({ thread_id: t.id, sender: "bot", body: "Sigo yo por aquí. ¿Te ayudo con algo más? 🙂" });
    await admin.from("ubrl_threads").update({ status: "bot", needs_human: false, unread_for_agent: 0, last_message_at: now }).eq("id", t.id);
  } else if (action === "close") {
    await admin.from("ubrl_threads").update({ status: "closed", needs_human: false, unread_for_agent: 0 }).eq("id", t.id);
  } else {
    await admin.from("ubrl_threads").update({ unread_for_agent: 0 }).eq("id", t.id);
  }

  const { data: msgs } = await admin
    .from("ubrl_messages")
    .select(MSG_COLS)
    .eq("thread_id", t.id)
    .order("id", { ascending: true })
    .limit(200);
  const { data: fresh } = await admin.from("ubrl_threads").select("id, status, needs_human, community_id, visitor_name, handoff_reason, user_id").eq("id", t.id).maybeSingle();
  return NextResponse.json({ thread: fresh, messages: await withMedia(admin, msgs) });
}
