import { NextResponse } from "next/server";
import { serviceSupabase, isUuid } from "@/lib/live-server";
import { threadForVisitor, MSG_COLS, withMedia } from "@/lib/ubrl";

export const dynamic = "force-dynamic";

/** Mensajes nuevos de la conversación del visitante (el token va en el cuerpo, nunca en la URL). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (!isUuid(body?.threadId)) return NextResponse.json({ error: "BAD" }, { status: 400 });
  const admin = serviceSupabase();
  const t = await threadForVisitor(admin, body.threadId, String(body?.token || ""));
  if (!t) return NextResponse.json({ error: "NO_ACCESS" }, { status: 403 });
  const after = Number.isFinite(Number(body?.after)) ? Number(body.after) : 0;
  const { data } = await admin
    .from("ubrl_messages")
    .select(MSG_COLS)
    .eq("thread_id", t.id)
    .gt("id", after)
    .order("id", { ascending: true })
    .limit(100);
  return NextResponse.json({ status: t.status, messages: await withMedia(admin, data) });
}
