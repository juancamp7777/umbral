import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto"; // 🛡️ Para el Escudo de Identidad

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// 1. VERIFICACIÓN DE META (Protocolo de enlace inicial - Intacto)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.META_VERIFY_TOKEN) {
    return new Response(challenge, { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

// 2. PROCESAMIENTO DE MENSAJES (Punto de Ingesta Blindado)
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text(); // Necesitamos el texto plano para validar la firma
    const body = JSON.parse(rawBody);

    // 🛡️ CÁMARA DE SEGURIDAD: Validación de Firma de Meta (SHA-256)
    const signature = req.headers.get("x-hub-signature-256");
    if (process.env.NODE_ENV === 'production') {
      const expectedSignature = "sha256=" + crypto
        .createHmac("sha256", process.env.META_APP_SECRET!)
        .update(rawBody)
        .digest("hex");

      if (signature !== expectedSignature) {
        return NextResponse.json({ error: "Firma de intruso detectada" }, { status: 401 });
      }
    }

    // 🕵️ INGESTA ESCALABLE: Procesamos todos los mensajes de la ráfaga
    const entries = body.entry || [];
    for (const entry of entries) {
      const messaging = entry.messaging || entry.changes?.[0]?.value || [];
      
      // Meta puede enviar objetos o arrays según el canal
      const messages = Array.isArray(messaging) ? messaging : [messaging];

      for (const msg of messages) {
        const senderId = msg.sender?.id || msg.from?.id;
        const text = msg.message?.text || msg.text?.body;

        if (senderId && text) {
          // Lanzamos la lógica sin bloquear el hilo para máxima velocidad
          processUmbralLogic(senderId, text).catch(e => console.error("Fallo Lógico:", e));
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("🔥 [ERROR_CRITICO_WEBHOOK]:", error);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}

// --- 🧠 MOTOR DE INTELIGENCIA COMUNICACIONAL ---
async function processUmbralLogic(senderId: string, text: string) {
  const cleanText = text.toUpperCase().trim();

  // 🕵️ ¿Quién es este Arquitecto en el búnker?
  const { data: userProfile } = await supabase
    .from("profiles")
    .select("id, credits, username")
    .eq("instagram_id", senderId)
    .maybeSingle();

  // CASO A: EL PROSPECTO (Atracción de Instagram)
  if (!userProfile) {
    if (cleanText === "NÚCLEO") {
      // 🛡️ Prevenir duplicidad de registro mediante RPC atómico
      const { error } = await supabase.rpc("welcome_instagram_lead", {
        p_insta_id: senderId,
        p_username: `Arquitecto_IG_${senderId.slice(-4)}`,
      });

      if (!error) {
        await sendMetaMessage(senderId, ">>> PROTOCOLO DE BIENVENIDA ACTIVADO. He verificado tu firma y activado 5 UNIDADES DE ENERGÍA en tu reactor. Úsalas aquí: https://umbral-os.com");
      }
    } else {
      await sendMetaMessage(senderId, "Saludos. He detectado tu presencia. Para acceder a las convergencias de arbitraje y recibir 5 créditos de cortesía, responde 'NÚCLEO'.");
    }
    return;
  }

  // CASO B: EL ARQUITECTO ACTIVO (Gestión de Energía)
  if (userProfile.credits > 0) {
    await sendMetaMessage(senderId, `Arquitecto ${userProfile.username}, tu reactor tiene ${userProfile.credits}⚡ activos. El Oráculo está listo para tu próxima consulta.`);
  } else {
    await sendMetaMessage(senderId, "ALERTA: Reactor sin combustible. Energía agotada. El Oráculo requiere recarga para procesar auditorías.");
  }
}

// 📡 FUNCIÓN DE SALIDA (Para hablarle a Instagram/WA)
async function sendMetaMessage(recipientId: string, messageText: string) {
  const url = `https://graph.facebook.com/v19.0/${process.env.META_PAGE_ID}/messages?access_token=${process.env.META_ACCESS_TOKEN}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text: messageText },
      }),
    });
    if (!res.ok) console.error("❌ Fallo respuesta Meta API:", await res.text());
  } catch (e) {
    console.error("❌ Error enviando mensaje a Meta:", e);
  }
}
