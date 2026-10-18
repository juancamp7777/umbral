import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
// Cliente con Service Role para operaciones de balance
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// 🛡️ Verifica que el webhook venga REALMENTE de PayPal (firma), usando PAYPAL_WEBHOOK_ID.
// Si no se puede verificar, devolvemos false y el webhook se rechaza.
async function verifyPayPalWebhook(req: NextRequest, body: any): Promise<boolean> {
  try {
    const webhookId = process.env.PAYPAL_WEBHOOK_ID;
    if (!webhookId) {
      console.error("PAYPAL_WEBHOOK_ID no configurado; se rechaza el webhook por seguridad.");
      return false;
    }
    const h = req.headers;
    const transmissionId = h.get("paypal-transmission-id");
    const transmissionTime = h.get("paypal-transmission-time");
    const transmissionSig = h.get("paypal-transmission-sig");
    const certUrl = h.get("paypal-cert-url");
    const authAlgo = h.get("paypal-auth-algo");
    if (!transmissionId || !transmissionTime || !transmissionSig || !certUrl || !authAlgo) {
      return false;
    }
    const base = "https://api-m.paypal.com";
    const auth = Buffer.from(
      `${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}:${process.env.PAYPAL_SECRET}`,
    ).toString("base64");
    const tokenRes = await fetch(`${base}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    const tokenData = await tokenRes.json();
    const accessToken = tokenData?.access_token;
    if (!accessToken) return false;
    const verifyRes = await fetch(`${base}/v1/notifications/verify-webhook-signature`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_algo: authAlgo,
        cert_url: certUrl,
        transmission_id: transmissionId,
        transmission_sig: transmissionSig,
        transmission_time: transmissionTime,
        webhook_id: webhookId,
        webhook_event: body,
      }),
    });
    const verifyData = await verifyRes.json();
    return verifyData?.verification_status === "SUCCESS";
  } catch (e: any) {
    console.error("Error verificando el webhook de PayPal:", e?.message);
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 🛡️ VERIFICACIÓN DE FIRMA. Arranca en MODO MONITOR (solo registra) para no romper pagos
    // reales mientras confirmamos que los webhooks legítimos pasan. Cuando PAYPAL_WEBHOOK_ENFORCE
    // = "true", se RECHAZAN los webhooks que no verifiquen (cierra la falsificación de pagos).
    const verificado = await verifyPayPalWebhook(req, body);
    const enforce = process.env.PAYPAL_WEBHOOK_ENFORCE === "true";
    if (verificado) {
      console.log("✅ Webhook de PayPal verificado OK.");
    } else {
      console.error(
        enforce
          ? "⛔ Webhook de PayPal NO verificado. Rechazado."
          : "⚠️ MONITOR: Webhook de PayPal NO verificado (se procesa igual por ahora; aún no se rechaza).",
      );
      if (enforce) {
        return NextResponse.json({ error: "Firma de webhook inválida" }, { status: 401 });
      }
    }

    const eventType = body.event_type;
    const resource = body.resource;

    // 🛡️ CÁMARA 1: SEGURO DE IDEMPOTENCIA (Anti-Duplicación de Capital y Energía)
    // Usamos el ID único de la transacción de PayPal para evitar que un lag de red te haga entregar doble saldo.
    const txRef = resource.id; 
    if (txRef) {
      const { data: yaProcesado } = await supabase
        .from("platform_earnings")
        .select("id")
        .eq("details", `PAYPAL_TX: ${txRef}`)
        .maybeSingle();

      if (yaProcesado) {
        console.log(`⚠️ [SISTEMA]: Transacción ${txRef} ya procesada. Evitando duplicidad.`);
        return NextResponse.json({ received: true });
      }
    }

    // 1. SEGURIDAD Y CUSTOM_ID (TU LÓGICA INTACTA)
    let customId = resource.custom_id || resource.custom;

    if (!customId && resource.billing_agreement_id) {
      const { data: subData } = await supabase
        .from("purchases")
        .select("user_id, community_id")
        .eq("subscription_id", resource.billing_agreement_id)
        .maybeSingle();
      if (subData) customId = `${subData.community_id}|${subData.user_id}`;
    }

    if (!customId) return NextResponse.json({ received: true });

    const [productId, userId] = customId.split("|");
    const amount = Number(
      resource.amount?.value || resource.total_amount?.value || 0,
    );

    // 🚀 [ NASA_MISSION_CRITICAL ]: EXTRACCIÓN DEL BÚNKER (NODO EXTRA)
    if (productId === "EXTRA_NODE" && eventType === "PAYMENT.CAPTURE.COMPLETED") {
      const pendingId = userId; 
      
      console.log(`⚡ [SISTEMA]: RECUPERANDO NODO DEL BÚNKER. LLAVE: ${pendingId}`);
      
      const { data: pendingData } = await supabase.from("pending_communities").select("*").eq("id", pendingId).single();

      if (pendingData) {
        const { error: insertError } = await supabase.from("communities").insert({
          title: pendingData.title, slug: pendingData.slug, description: pendingData.description,
          category: pendingData.category, is_premium: pendingData.is_premium, owner_id: pendingData.user_id 
        });

        if (!insertError) {
          await supabase.from("pending_communities").delete().eq("id", pendingId);
          await supabase.from("platform_earnings").insert({
            amount: amount, source: "extra_node_fee", details: `PAYPAL_TX: ${txRef} | Nodo Extra: ${pendingData.title}`
          });
          
          await sendTelegram(`🚀 *NODO EXTRA DESBLOQUEADO (PayPal)*\nComunidad: ${pendingData.title}\nMonto: $${amount}`);
          return NextResponse.json({ received: true }); 
        } else {
          console.error("❌ Fallo al insertar nodo:", insertError);
        }
      }
    }

    // 🚀 [ NASA_MISSION_CRITICAL ]: INYECCIÓN DEL MOTOR DE ARBITRAJE P2P
    if (eventType === "PAYMENT.CAPTURE.COMPLETED") {
      const { data: orderExists } = await supabase
        .from("void_market_orders")
        .select("id")
        .eq("id", productId)
        .eq("status", "OPEN")
        .maybeSingle();

      if (orderExists) {
        console.log("⚡ [SISTEMA]: DETECTADA TRANSACCIÓN DE ARBITRAJE P2P. INICIANDO LIQUIDACIÓN...");

        const { data: result, error } = await supabase.rpc("execute_p2p_arbitrage", {
          p_order_id: productId, p_buyer_id: userId,
        });

        if (!error) {
          await supabase.from("platform_earnings").insert({
            amount: amount * 0.1, source: "p2p_arbitrage_fee", details: `PAYPAL_TX: ${txRef} | Arbitraje: Orden ${productId} por ${userId}`,
          });

          console.log("✅ [SISTEMA]: FLUJO DE ENERGÍA TRANSFERIDO Y PEAJE COBRADO.");
          return NextResponse.json({ received: true });
        } else {
          console.error("❌ [CRÍTICO]: FALLO EN LIQUIDACIÓN ATÓMICA:", error.message);
          return NextResponse.json({ error: "Atomic failure" }, { status: 500 });
        }
      }
    }

    // 🚀 [ UMBRAL_CORE ]: INYECCIÓN DE RECARGA DE ENERGÍA IA
    if (productId === "IA_ENERGY" && eventType === "PAYMENT.CAPTURE.COMPLETED") {
      console.log(`⚡ [SISTEMA]: DETECTADA RECARGA DE ENERGÍA PARA USUARIO ${userId}`);

      // 🛡️ Idempotencia propia: el detalle lleva sufijo, así que el chequeo global exacto no lo atrapa.
      // Evita doble abono de créditos si PayPal reintenta el webhook.
      const { data: dupEnergy } = await supabase
        .from("platform_earnings").select("id").eq("source", "ia_energy_sale").ilike("details", `%${txRef}%`).maybeSingle();
      if (dupEnergy) return NextResponse.json({ received: true });

      let creditsToAdd = 0;
      if (amount >= 9 && amount < 15) creditsToAdd = 50;
      else if (amount >= 28 && amount < 40) creditsToAdd = 250;
      else if (amount >= 98) creditsToAdd = 1000;

      if (creditsToAdd > 0) {
        const { error: energyError } = await supabase.rpc("increment_credits", {
          user_id: userId, amount_to_add: creditsToAdd,
        });

        if (!energyError) {
          await supabase.from("platform_earnings").insert({
            amount: amount, source: "ia_energy_sale", details: `PAYPAL_TX: ${txRef} | Recarga IA: ${creditsToAdd} cr. para ${userId}`,
          });

          await sendTelegram(`⚡ *RECARGA DE ENERGÍA IA*\nUsuario: ${userId}\nCréditos: +${creditsToAdd}\nMonto: $${amount}`);
          return NextResponse.json({ received: true });
        } else {
          console.error("❌ [CRÍTICO]: Error inyectando energía:", energyError.message);
        }
      }
    }

    // 🏷️ [ WHITE-LABEL ]: activa el plan white-label del tenant (30 días)
    if (productId === "WHITELABEL" && eventType === "PAYMENT.CAPTURE.COMPLETED") {
      const tenantId = userId; // en WHITELABEL el 2º campo del custom_id es el TENANT id
      const { data: dupWl } = await supabase
        .from("platform_earnings").select("id").eq("source", "whitelabel_sale").ilike("details", `%${txRef}%`).maybeSingle();
      if (dupWl) return NextResponse.json({ received: true });
      if (amount >= 45 && tenantId) {
        const { data: tn } = await supabase.from("tenants").select("plan_expires_at").eq("id", tenantId).maybeSingle();
        const now = new Date();
        const anchor = tn?.plan_expires_at && new Date(tn.plan_expires_at) > now ? new Date(tn.plan_expires_at) : now;
        anchor.setDate(anchor.getDate() + 30);
        await supabase.from("tenants").update({ plan: "whitelabel", status: "active", plan_expires_at: anchor.toISOString() }).eq("id", tenantId);
        await supabase.from("platform_earnings").insert({ amount, source: "whitelabel_sale", details: `PAYPAL_TX: ${txRef} | White-label 30d tenant ${tenantId}` });
        await sendTelegram(`🏷️ *WHITE-LABEL ACTIVADO*\nTenant: ${tenantId}\nMonto: $${amount}\nVence: ${anchor.toLocaleDateString()}`);
      }
      return NextResponse.json({ received: true });
    }

    // 🎯 [ PREDATOR ]: Desbloqueo de la herramienta de lujo MarketPredator (30 días)
    if (productId === "PREDATOR" && eventType === "PAYMENT.CAPTURE.COMPLETED") {
      // Idempotencia propia (el detalle lleva sufijo, el chequeo global exacto no lo atrapa)
      const { data: dupPred } = await supabase
        .from("platform_earnings").select("id").eq("source", "predator_sale").ilike("details", `%${txRef}%`).maybeSingle();
      if (dupPred) return NextResponse.json({ received: true });

      if (amount >= 25) {
        const { data: prof } = await supabase
          .from("profiles").select("predator_expires_at").eq("id", userId).maybeSingle();
        const now = new Date();
        const anchor =
          prof?.predator_expires_at && new Date(prof.predator_expires_at) > now
            ? new Date(prof.predator_expires_at)
            : now;
        anchor.setDate(anchor.getDate() + 30);
        await supabase
          .from("profiles")
          .update({ has_predator: true, predator_expires_at: anchor.toISOString() })
          .eq("id", userId);
        await supabase.from("platform_earnings").insert({
          amount: amount, source: "predator_sale",
          details: `PAYPAL_TX: ${txRef} | MarketPredator 30d para ${userId}`,
        });
        await sendTelegram(`🎯 *MARKETPREDATOR DESBLOQUEADO*\nUsuario: ${userId}\nMonto: $${amount}\nVence: ${anchor.toLocaleDateString()}`);
      } else {
        console.warn(`⚠️ Pago PREDATOR insuficiente ($${amount}) de ${userId}. No se otorga.`);
      }
      return NextResponse.json({ received: true });
    }

    // --- CASO 1: PRODUCTOS, RECURSOS O EVENTOS (PAGO ÚNICO) ---
    if (eventType === "PAYMENT.CAPTURE.COMPLETED") {
      let finalOwnerId = null;
      let finalCommunityId = null;

      // 🛡️ CÁMARA 3: RADAR DE TRIPLE FRECUENCIA (Búsqueda en paralelo ultrarrápida)
      const [resProd, resRes, resEv] = await Promise.all([
        supabase.from("community_products").select("community_id, creator_id").eq("id", productId).maybeSingle(),
        supabase.from("community_resources").select("community_id").eq("id", productId).maybeSingle(),
        supabase.from("community_events").select("community_id").eq("id", productId).maybeSingle()
      ]);

      // 🔗 RE-CONEXIÓN DE TU VARIABLE 'item'
      const item = resProd.data; 

      if (item) {
        finalCommunityId = item.community_id;
        finalOwnerId = item.creator_id;
      }

      // 2. Si no es producto, usar datos de Recursos
      if (!finalCommunityId) {
        if (resRes.data) finalCommunityId = resRes.data.community_id;
      }

      // 3. Si no es ni producto ni PDF, usar datos de Eventos
      if (!finalCommunityId) {
        if (resEv.data) finalCommunityId = resEv.data.community_id;
      }

      // 4. Recuperar dueño si vino de Recursos/Eventos
      if (finalCommunityId && !finalOwnerId) {
        const { data: comm } = await supabase.from("communities").select("owner_id").eq("id", finalCommunityId).single();
        finalOwnerId = comm?.owner_id;
      }

      // ⚡ EJECUCIÓN DE LIQUIDACIÓN Y PEAJE
      if (finalCommunityId && finalOwnerId) {
        const { data: activeCommission } = await supabase.rpc("get_active_commission", { target_community_id: finalCommunityId });
        const { data: volRate } = await supabase.rpc("get_creator_rate", { p_creator: finalOwnerId });
        // 🎁 El creador siempre paga la MENOR tarifa (override o por volumen): nunca más que antes.
        const tasaComision = Math.min(Number(activeCommission || 0.05), Number(volRate || 0.05));
        const miComision = amount * tasaComision;
        const pagoCreador = amount - miComision;

        await supabase.rpc("increment_creator_balance", { creator_id_input: finalOwnerId, amount_input: pagoCreador });

        await supabase.from("purchases_products").insert({
          product_id: productId, community_id: finalCommunityId, user_id: userId, price: amount, commission_amount: miComision, status: "active",
        });

        await supabase.from("platform_earnings").insert({
          community_id: finalCommunityId, amount: miComision, source: "product_sale", details: `PAYPAL_TX: ${txRef} | Com. ${tasaComision * 100}% - Activo: ${productId}`,
        });

        // 🎁 Regalo de bienvenida: 50 créditos de energía IA en la PRIMERA venta real del creador.
        // Cuesta ~centavos (tokens), vale mucho, y solo tras generar ingresos reales → gana-gana.
        const { data: giftDone } = await supabase.from("creator_gifts").select("id").eq("creator_id", finalOwnerId).eq("gift_type", "welcome_credits").maybeSingle();
        if (!giftDone) {
          await supabase.rpc("increment_credits", { user_id: finalOwnerId, amount_to_add: 50 });
          await supabase.from("creator_gifts").insert({ creator_id: finalOwnerId, gift_type: "welcome_credits", detail: "50 creditos por primera venta real" });
          await sendTelegram(`🎁 *REGALO DE BIENVENIDA*\n50 creditos de energia a ${finalOwnerId} (primera venta real).`);
        }

        await sendTelegram(`💰 *VENTA DE ACTIVO DETECTADA*\nMonto: $${amount}\nTu Comisión: $${miComision.toFixed(2)}\nComunidad: ${finalCommunityId}\nActivo ID: ${productId}`);
        console.log("✅ [SISTEMA]: Activo liquidado con éxito.");
      }
    }

    // --- CASO 2: MEMBRESÍAS (SUSCRIPCIONES) ---
    if (eventType === "BILLING.SUBSCRIPTION.ACTIVATED" || eventType === "PAYMENT.SALE.COMPLETED") {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      let miComision = 0;

      const { data: comm } = await supabase.from("communities").select("owner_id, id").eq("id", productId).maybeSingle();
      const { data: ownerProfile } = await supabase.from("profiles").select("role").eq("id", comm?.owner_id).maybeSingle();

      const esPagoAlAmo = ownerProfile?.role === "admin" && ((amount >= 9 && amount <= 11) || (amount >= 28 && amount <= 30));

      if (esPagoAlAmo) {
        await supabase.from("platform_earnings").insert({
          community_id: productId, amount: amount, source: amount > 20 ? "admin_subscription" : "extra_community_fee", details: `PAYPAL_TX: ${txRef}`
        });

        await resend.emails.send({
          from: "Umbral <noreply@umbral.network>", to: "juancampos77774444@gmail.com",
          subject: `👑 ¡Tributo de $${amount} Recibido!`, html: `<p>Amo, el usuario <strong>${userId}</strong> ha pagado.</p>`,
        });

        await sendTelegram(`👑 *TRIBUTO RECIBIDO*\nMonto: $${amount}\nTipo: ${amount > 20 ? "Suscripción" : "Fee"}`);
      } else if (comm?.owner_id) {
        const { data: activeCommSub } = await supabase.rpc("get_active_commission", { target_community_id: comm.id });
        const { data: volRateSub } = await supabase.rpc("get_creator_rate", { p_creator: comm.owner_id });
        const tasaSub = Math.min(Number(activeCommSub || 0.05), Number(volRateSub || 0.05));
        miComision = amount * tasaSub;
        const pagoCreadorSub = amount - miComision;

        await supabase.rpc("increment_creator_balance", { creator_id_input: comm.owner_id, amount_input: pagoCreadorSub });

        await supabase.from("platform_earnings").insert({
          community_id: comm.id, amount: miComision, source: "subscription_fee", details: `PAYPAL_TX: ${txRef}`
        });

        await sendTelegram(`📈 *COMISIÓN (${(tasaSub * 100).toFixed(0)}%)*\nGanancia: $${miComision.toFixed(2)}\nVenta: $${amount}`);
      }

      const subscriptionId = resource.billing_agreement_id || resource.id;
      await supabase.from("purchases").upsert({
        user_id: userId, community_id: productId, status: "active", price: amount,
        commission_amount: miComision, expires_at: expiresAt.toISOString(), subscription_id: subscriptionId,
      }, { onConflict: "user_id,community_id" });
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("❌ Error Webhook:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Función auxiliar para Telegram
async function sendTelegram(text: string) {
  try {
    await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text: text, parse_mode: "Markdown" }),
    });
  } catch (e) { console.error("Error Telegram:", e); }
}
