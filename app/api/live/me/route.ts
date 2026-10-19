import { NextResponse } from "next/server";
import { liveKitConfigured, rateLimited, roomAccess, roomService, serviceSupabase, userFromRequest } from "@/lib/live-server";
import { cleanLang } from "@/lib/live-translate";

export const dynamic = "force-dynamic";

/**
 * 🙋 Mis datos dentro de la sala: idioma que quiero escuchar, idioma en el que hablo y mano
 * levantada. Los cambia el servidor (el navegador no puede tocar su propio nombre ni su rol),
 * y LiveKit se los muestra a todos al instante.
 */
export async function POST(req: Request) {
  try {
    if (!liveKitConfigured()) return NextResponse.json({ error: "SALA_NO_CONFIGURADA" }, { status: 503 });
    const supabase = serviceSupabase();
    const user = await userFromRequest(req, supabase);
    if (!user) return NextResponse.json({ error: "NO_AUTORIZADO" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const room = String(body?.room || "");
    const access = await roomAccess(supabase, user, room);
    if (!access.ok) return NextResponse.json({ error: access.reason }, { status: 403 });
    if (rateLimited(`me:${user.id}`, 20, 10_000)) return NextResponse.json({ error: "DEMASIADO_RAPIDO" }, { status: 429 });

    const attributes: Record<string, string> = {};
    const lang = cleanLang(body?.lang);
    const speak = cleanLang(body?.speak);
    if (lang) attributes.lang = lang;
    if (speak) attributes.speak = speak;
    if (typeof body?.hand === "boolean") attributes.hand = body.hand ? String(Date.now()) : "0";
    if (!Object.keys(attributes).length) return NextResponse.json({ error: "NADA_QUE_CAMBIAR" }, { status: 400 });

    try {
      await roomService().updateParticipant(room, user.id, { attributes });
    } catch {
      // Todavía no terminó de entrar (o ya salió): el navegador lo vuelve a intentar.
      return NextResponse.json({ error: "NO_ESTAS_EN_LA_SALA" }, { status: 409 });
    }
    return NextResponse.json({ ok: true, attributes });
  } catch (error: any) {
    console.error("❌ Sala en vivo (mis datos):", error?.message);
    return NextResponse.json({ error: "ERROR" }, { status: 500 });
  }
}
