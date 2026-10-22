import { NextResponse } from "next/server";
import crypto from "crypto";
import { serviceSupabase, isUuid, rateLimited, userFromRequest } from "@/lib/live-server";
import {
  threadForVisitor,
  cleanText,
  botReply,
  HANDOFF_NOTE,
  HANDOFF_NOTE_EN,
  MSG_COLS,
  MEDIA_BUCKET,
  parseImage,
  withMedia,
  brandOf,
} from "@/lib/ubrl";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** El visitante escribe (texto y, si quiere, una captura); si la conversación está con el bot, UBRL responde. */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    if (!isUuid(body?.threadId)) return NextResponse.json({ error: "BAD" }, { status: 400 });
    const image = body?.image ? parseImage(body.image) : null;
    if (body?.image && !image) return NextResponse.json({ error: "BAD_IMAGE" }, { status: 400 });
    const text = cleanText(body?.text) || (image ? "📷" : "");
    if (!text) return NextResponse.json({ error: "EMPTY" }, { status: 400 });

    const admin = serviceSupabase();
    const t = await threadForVisitor(admin, body.threadId, String(body?.token || ""));
    if (!t) return NextResponse.json({ error: "NO_ACCESS" }, { status: 403 });
    if (t.status === "closed") return NextResponse.json({ error: "CLOSED" }, { status: 409 });

    // Límite: 12 mensajes por minuto en memoria y 40 cada 10 minutos en la base de datos; 10 capturas por hora
    if (rateLimited(`ubrl-send:${t.id}`, 12, 60_000)) return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
    if (image && rateLimited(`ubrl-img:${t.id}`, 10, 3600_000)) return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
    const since = new Date(Date.now() - 10 * 60_000).toISOString();
    const { count } = await admin
      .from("ubrl_messages")
      .select("id", { count: "exact", head: true })
      .eq("thread_id", t.id)
      .eq("sender", "visitor")
      .gte("created_at", since);
    if ((count || 0) >= 40) return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });

    // ¿Quién escribe? Los datos de la cuenta solo se usan si la sesión es de la dueña del chat.
    const user = await userFromRequest(req, admin).catch(() => null);
    let ownerId: string | null = t.user_id || null;
    if (user && !t.user_id) {
      ownerId = user.id;
      await admin.from("ubrl_threads").update({ user_id: user.id }).eq("id", t.id);
    }
    const accountUser = user && ownerId === user.id ? user.id : null;

    let media_path: string | null = null;
    if (image) {
      const ext = image.mime === "image/png" ? "png" : image.mime === "image/webp" ? "webp" : "jpg";
      const path = `${t.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await admin.storage
        .from(MEDIA_BUCKET)
        .upload(path, Buffer.from(image.base64, "base64"), { contentType: image.mime, upsert: false });
      if (upErr) return NextResponse.json({ error: "UPLOAD" }, { status: 500 });
      media_path = path;
    }

    const { data: mine } = await admin
      .from("ubrl_messages")
      .insert({ thread_id: t.id, sender: "visitor", body: text, media_path })
      .select(MSG_COLS)
      .single();
    const now = new Date().toISOString();
    const out: any[] = mine ? [mine] : [];

    if (t.status === "bot") {
      const { data: hist } = await admin
        .from("ubrl_messages")
        .select("sender, body, media_path")
        .eq("thread_id", t.id)
        .order("id", { ascending: false })
        .limit(14);
      const history = (hist || []).reverse().map((m: any) => ({ sender: m.sender, body: m.media_path ? `${m.body} [mandó una captura]` : m.body }));
      const answer = await botReply(admin, t, history, { userId: accountUser, image, brand: await brandOf(admin, t.tenant_id) });
      const rows: any[] = [{ thread_id: t.id, sender: "bot", body: answer.reply, actions: answer.actions?.length ? answer.actions : null }];
      if (answer.handoff) rows.push({ thread_id: t.id, sender: "bot", body: body?.lang === "en" ? HANDOFF_NOTE_EN : HANDOFF_NOTE });
      const { data: bot } = await admin.from("ubrl_messages").insert(rows).select(MSG_COLS);
      out.push(...(bot || []));
      await admin
        .from("ubrl_threads")
        .update(
          answer.handoff
            ? { status: "human", needs_human: true, unread_for_agent: (t.unread_for_agent || 0) + 1, last_message_at: now, handoff_reason: answer.reason || null }
            : { last_message_at: now },
        )
        .eq("id", t.id);
      // Aviso a Juan por Telegram cuando una conversación de soporte pide una persona
      if (answer.handoff && !t.community_id && !t.tenant_id && process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
        await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: process.env.TELEGRAM_CHAT_ID,
            text: `💬 UBRL: alguien pide una persona en el soporte.\n${answer.reason ? `Resumen: ${answer.reason.slice(0, 400)}\n` : ""}Mensaje: "${text.slice(0, 300)}"${image ? " (con captura)" : ""}\nResponde en umbral.network/inbox`,
          }),
        }).catch(() => {});
      }
      return NextResponse.json({ status: answer.handoff ? "human" : "bot", messages: await withMedia(admin, out) });
    }

    // Con una persona: solo se avisa que hay un mensaje nuevo
    await admin
      .from("ubrl_threads")
      .update({ needs_human: true, unread_for_agent: (t.unread_for_agent || 0) + 1, last_message_at: now })
      .eq("id", t.id);
    return NextResponse.json({ status: t.status, messages: await withMedia(admin, out) });
  } catch (e: any) {
    console.error("UBRL send:", e?.message);
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
