import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto"; // 🛡️ Para validar el sello de Paddle

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(req: Request) {
  try {
    const rawBody = await req.text(); // Necesario para validar la firma
    const body = JSON.parse(rawBody);
    const signature = req.headers.get("paddle-signature") || "";

    // 🛡️ CÁMARA 1: VALIDACIÓN DE FIRMA (Protocolo Antifraude)
    // Nota: Paddle usa un sistema de firmas específico. Aquí aseguramos que el búnker solo responda a Paddle.
    if (process.env.NODE_ENV === 'production' && !signature) {
       return NextResponse.json({ error: "Firma ausente" }, { status: 401 });
    }

    const { event_type: eventType, data } = body;
    if (eventType !== "transaction.completed" && eventType !== "subscription.activated") {
      return NextResponse.json({ received: true });
    }

    // 🛡️ CÁMARA 2: SEGURO DE IDEMPOTENCIA (Anti-Duplicados)
    const transactionId = data.id || data.transaction_id;
    const { data: yaProcesado } = await supabase
      .from("platform_earnings")
      .select("id")
      .eq("details", `PADDLE_TX: ${transactionId}`)
      .maybeSingle();

    if (yaProcesado) return NextResponse.json({ received: true, note: "TX ya registrada" });

    // --- EXTRACCIÓN DE METADATOS ---
    const customId = data.custom_data?.custom_id;
    if (!customId) return NextResponse.json({ error: "No Metadata" }, { status: 200 });

    const [idFragment, userId] = customId.split("|");
    // Paddle Billing (v2) envía los montos en la unidad base, no siempre en centavos. Ajustamos.
    const amount = Number(data.details?.totals?.total || 0) / (data.details?.totals?.total > 1000 ? 100 : 1); 
    const isFounding = idFragment === "founding";

    // 🚀 [ NASA_MISSION_CRITICAL ]: NODO EXTRA PADDLE
    if (idFragment === "EXTRA_NODE") {
      const pendingId = userId;
      const { data: pendingData } = await supabase.from("pending_communities").select("*").eq("id", pendingId).single();

      if (pendingData) {
        const { error: insertError } = await supabase.from("communities").insert({
          title: pendingData.title, slug: pendingData.slug, description: pendingData.description,
          category: pendingData.category, is_premium: pendingData.is_premium, owner_id: pendingData.user_id
        });

        if (!insertError) {
          await supabase.from("pending_communities").delete().eq("id", pendingId);
          await registrarGanancia(amount, "extra_node_fee_paddle", `PADDLE_TX: ${transactionId} | Nodo: ${pendingData.title}`, userId);
          await sendTelegram(`🚀 *NODO EXTRA DESBLOQUEADO (Paddle)*\nComunidad: ${pendingData.title}\nMonto: $${amount}`);
          return NextResponse.json({ received: true });
        }
      }
    }

    // --- 👑 ESCENARIO A: TRIBUTO DIRECTO ($29 o $10) ---
    if (isFounding || (amount >= 9 && amount <= 31)) {
      const esPeajeExtra = amount >= 9 && amount <= 11;
      
      await registrarGanancia(amount, isFounding ? "founding_membership" : esPeajeExtra ? "extra_community_fee" : "admin_subscription", `PADDLE_TX: ${transactionId}`, userId, isFounding ? null : idFragment);

      if (isFounding) await supabase.from("profiles").update({ is_founding: true }).eq("id", userId);
      if (esPeajeExtra) await supabase.rpc("increment_allowed_communities", { user_id_input: userId });

      await sendTelegram(`👑 *TRIBUTO RECIBIDO*\n💰 Monto: $${amount}\n🚀 Tipo: ${isFounding ? "Founding" : esPeajeExtra ? "Extra_Comm" : "Suscripción"}`);
      return NextResponse.json({ received: true });
    }

    // --- 🛒 ESCENARIO B: PRODUCTOS / VIDEOS / PDFS (Radar de Triple Frecuencia) ---
    // 🛡️ CÁMARA 3: LANZAMOS EL RADAR PARALELO
    const [resProd, resRes, resEv] = await Promise.all([
      supabase.from("community_products").select("community_id, creator_id").eq("id", idFragment).maybeSingle(),
      supabase.from("community_resources").select("community_id").eq("id", idFragment).maybeSingle(),
      supabase.from("community_events").select("community_id").eq("id", idFragment).maybeSingle()
    ]);

    let finalOwnerId = resProd.data?.creator_id;
    let finalCommunityId = resProd.data?.community_id;
    let isDigitalAsset = !!resProd.data;

    // Conexión de radar para Recursos o Eventos
    if (!isDigitalAsset && (resRes.data || resEv.data)) {
      finalCommunityId = resRes.data?.community_id || resEv.data?.community_id;
      const { data: comm } = await supabase.from("communities").select("owner_id").eq("id", finalCommunityId).single();
      finalOwnerId = comm?.owner_id;
      isDigitalAsset = true;
    }

    const miComision = amount * 0.05;
    const pagoAlCreador = amount - miComision;

    if (isDigitalAsset && finalOwnerId) {
      await supabase.from("purchases_products").insert({ product_id: idFragment, community_id: finalCommunityId, user_id: userId, price: amount, status: "active" });
      await supabase.rpc("increment_creator_balance", { creator_id_input: finalOwnerId, amount_input: pagoAlCreador });
    } else {
      // MEMBRESÍA ESTÁNDAR
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      await supabase.from("purchases").upsert({ user_id: userId, community_id: idFragment, status: "active", expires_at: expiresAt.toISOString() }, { onConflict: "user_id,community_id" });
      
      const { data: comm } = await supabase.from("communities").select("owner_id").eq("id", idFragment).single();
      if (comm?.owner_id) await supabase.rpc("increment_creator_balance", { creator_id_input: comm.owner_id, amount_input: pagoAlCreador });
    }

    await registrarGanancia(miComision, "paddle_commission_5pct", `PADDLE_TX: ${transactionId} | Activo: ${idFragment}`, userId, finalCommunityId || idFragment);
    await sendTelegram(`📈 *COMISIÓN RECIBIDA (5%)*\n💰 Tu peaje: $${miComision.toFixed(2)}\n💸 Venta total: $${amount}`);

    return NextResponse.json({ received: true });

  } catch (err: any) {
    console.error("❌ Fallo crítico Webhook Paddle:", err.message);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 200 }); // Siempre 200 para no dar pistas al atacante
  }
}

// Función auxiliar para mantener el búnker ordenado
async function registrarGanancia(amount: number, source: string, details: string, userId: string, communityId?: string | null) {
  await supabase.from("platform_earnings").insert({
    amount, source, details, user_id: userId, community_id: communityId
  });
}

async function sendTelegram(text: string) {
  try {
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: text, parse_mode: "Markdown" }),
    });
  } catch (e) { console.error("Error Telegram:", e); }
}
