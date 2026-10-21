import { NextResponse } from "next/server";
import { serviceSupabase, isUuid, rateLimited } from "@/lib/live-server";
import { threadForVisitor, cleanText, botReply, HANDOFF_NOTE, HANDOFF_NOTE_EN } from "@/lib/ubrl";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** El visitante escribe; si la conversación está con el bot, UBRL responde. */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    if (!isUuid(body?.threadId)) return NextResponse.json({ error: "BAD" }, { status: 400 });
    const text = cleanText(body?.text);
    if (!text) return NextResponse.json({ error: "EMPTY" }, { status: 400 });

    const admin = serviceSupabase();
    const t = await threadForVisitor(admin, body.threadId, String(body?.token || ""));
    if (!t) return NextResponse.json({ error: "NO_ACCESS" }, { status: 403 });
    if (t.status === "closed") return NextResponse.json({ error: "CLOSED" }, { status: 409 });

    // Límite: 12 mensajes por minuto en memoria y 40 cada 10 minutos en la base de datos
    if (rateLimited(`ubrl-send:${t.id}`, 12, 60_000)) return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
    const since = new Date(Date.now() - 10 * 60_000).toISOString();
    const { count } = await admin
      .from("ubrl_messages")
      .select("id", { count: "exact", head: true })
      .eq("thread_id", t.id)
      .eq("sender", "visitor")
      .gte("created_at", since);
    if ((count || 0) >= 40) return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });

    const { data: mine } = await admin
      .from("ubrl_messages")
      .insert({ thread_id: t.id, sender: "visitor", body: text })
      .select("id, sender, body, created_at")
      .single();
    const now = new Date().toISOString();
    const out: any[] = mine ? [mine] : [];

    if (t.status === "bot") {
      const { data: hist } = await admin
        .from("ubrl_messages")
        .select("sender, body")
        .eq("thread_id", t.id)
        .order("id", { ascending: false })
        .limit(14);
      const answer = await botReply(admin, t, (hist || []).reverse());
      const rows = [{ thread_id: t.id, sender: "bot", body: answer.reply }];
      if (answer.handoff) rows.push({ thread_id: t.id, sender: "bot", body: body?.lang === "en" ? HANDOFF_NOTE_EN : HANDOFF_NOTE });
      const { data: bot } = await admin.from("ubrl_messages").insert(rows).select("id, sender, body, created_at");
      out.push(...(bot || []));
      await admin
        .from("ubrl_threads")
        .update(
          answer.handoff
            ? { status: "human", needs_human: true, unread_for_agent: (t.unread_for_agent || 0) + 1, last_message_at: now }
            : { last_message_at: now },
        )
        .eq("id", t.id);
      // Aviso a Juan por Telegram cuando una conversación de soporte pide una persona
      if (answer.handoff && !t.community_id && process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
        await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: `💬 UBRL: alguien pide una persona en el soporte.\n"${text.slice(0, 300)}"\nResponde en umbral.network/inbox` }),
        }).catch(() => {});
      }
      return NextResponse.json({ status: answer.handoff ? "human" : "bot", messages: out });
    }

    // Con una persona: solo se avisa que hay un mensaje nuevo
    await admin
      .from("ubrl_threads")
      .update({ needs_human: true, unread_for_agent: (t.unread_for_agent || 0) + 1, last_message_at: now })
      .eq("id", t.id);
    return NextResponse.json({ status: t.status, messages: out });
  } catch (e: any) {
    console.error("UBRL send:", e?.message);
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
