import { NextResponse } from "next/server";
import { serviceSupabase, userFromRequest, isUuid, rateLimited } from "@/lib/live-server";
import { hashToken, newToken, threadForVisitor, BOT_NAME, MSG_COLS, withMedia } from "@/lib/ubrl";
import { getTenant, MASTER_TENANT_ID, MASTER_TENANT } from "@/lib/tenant";

export const dynamic = "force-dynamic";

/** Abre (o recupera) la conversación del visitante con UBRL. */
export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const admin = serviceSupabase();
    const communityId = isUuid(body?.communityId) ? body.communityId : null;

    // Conversación guardada en este navegador
    if (isUuid(body?.threadId) && typeof body?.token === "string") {
      const t = await threadForVisitor(admin, body.threadId, body.token);
      if (t && (t.community_id || null) === communityId && t.status !== "closed") {
        const { data: msgs } = await admin
          .from("ubrl_messages")
          .select(MSG_COLS)
          .eq("thread_id", t.id)
          .order("id", { ascending: true })
          .limit(100);
        return NextResponse.json({ threadId: t.id, token: body.token, status: t.status, messages: await withMedia(admin, msgs) });
      }
    }

    const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "anon";
    if (rateLimited(`ubrl-session:${ip}`, 10, 10 * 60_000)) {
      return NextResponse.json({ error: "RATE_LIMIT" }, { status: 429 });
    }

    let title = "";
    if (communityId) {
      const { data: c } = await admin.from("communities").select("title").eq("id", communityId).maybeSingle();
      if (!c) return NextResponse.json({ error: "NO_COMMUNITY" }, { status: 404 });
      title = c.title || "";
    }

    // Marca del dominio: el soporte de una marca blanca le llega a su dueño y UBRL habla con su nombre
    const tenant = await getTenant().catch(() => MASTER_TENANT);
    const tenantId = tenant.id !== MASTER_TENANT_ID ? tenant.id : null;
    const brand = tenantId ? tenant.name : "Umbral";

    const user = await userFromRequest(req, admin);
    let name: string | null = null;
    if (user) {
      const { data: p } = await admin.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
      name = p?.display_name || null;
    }

    const token = newToken();
    const { data: t, error } = await admin
      .from("ubrl_threads")
      .insert({ community_id: communityId, tenant_id: tenantId, token_hash: hashToken(token), user_id: user?.id || null, visitor_name: name })
      .select("id, status")
      .single();
    if (error || !t) return NextResponse.json({ error: "NO_THREAD" }, { status: 500 });

    const en = body?.lang === "en";
    const greeting = en
      ? communityId
        ? `Hi${name ? `, ${name}` : ""}! I'm ${BOT_NAME}, the assistant for ${title || "this community"}. Ask me anything about the community or about ${brand}.`
        : `Hi${name ? `, ${name}` : ""}! I'm ${BOT_NAME}, ${brand}'s assistant. How can I help? If needed, I'll pass you to a person on the team.`
      : communityId
      ? `¡Hola${name ? `, ${name}` : ""}! Soy ${BOT_NAME}, el asistente de ${title || "esta comunidad"}. Pregúntame lo que quieras sobre la comunidad o sobre ${brand}.`
      : `¡Hola${name ? `, ${name}` : ""}! Soy ${BOT_NAME}, el asistente de ${brand}. ¿En qué te ayudo? Si hace falta, te paso con una persona del equipo.`;
    const { data: first } = await admin
      .from("ubrl_messages")
      .insert({ thread_id: t.id, sender: "bot", body: greeting })
      .select(MSG_COLS)
      .single();

    return NextResponse.json({ threadId: t.id, token, status: t.status, messages: await withMedia(admin, first ? [first] : []) });
  } catch (e: any) {
    console.error("UBRL session:", e?.message);
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
