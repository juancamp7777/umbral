import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const MI_WALLET_UMBRAL = "0x8e6a6b308fe0C76145166d75f4DD029BF5315841".toLowerCase();

export async function POST(req: NextRequest) {
  try {
    // 🛡️ CÁMARA 1: Autenticidad de la Fuente
    const signature = req.headers.get("helio-signature");
    if (!signature && process.env.NODE_ENV === 'production') {
       return NextResponse.json({ error: "Firma ausente" }, { status: 401 });
    }

    const body = await req.json();
    const { event, data } = body;
    if (event !== "payment.success") return NextResponse.json({ received: true });

    const userId = data.customer_id;
    const productId = data.product_id;
    const amount = Number(data.amount);
    const recipients = data.recipients || [];

    // 🛡️ CÁMARA 2: Detector de Duplicados (Anti-Spam de Capital)
    const txRef = data.transaction_signature || data.id;
    const { data: yaProcesado } = await supabase
      .from("platform_earnings")
      .select("id")
      .eq("details", `TX_REF: ${txRef}`)
      .maybeSingle();

    if (yaProcesado) return NextResponse.json({ received: true });

    // 🚀 [ NASA_MISSION_CRITICAL ]: NODO EXTRA WEB3
    if (productId && productId.startsWith("EXTRA_NODE|")) {
      const pendingId = productId.split("|")[1];
      const { data: pendingData } = await supabase.from("pending_communities").select("*").eq("id", pendingId).single();

      if (pendingData) {
        const { error: insertError } = await supabase.from("communities").insert({
          title: pendingData.title, slug: pendingData.slug, description: pendingData.description,
          category: pendingData.category, is_premium: pendingData.is_premium, owner_id: pendingData.user_id
        });

        if (!insertError) {
          await supabase.from("pending_communities").delete().eq("id", pendingId);
          await supabase.from("platform_earnings").insert({
            amount: amount, source: "extra_node_fee_crypto", details: `TX_REF: ${txRef} | Nodo: ${pendingData.title}`
          });
          return NextResponse.json({ received: true });
        }
      }
    }

    // --- 🕵️ NIVEL 1: CÁLCULO DE PEAJE DINÁMICO ---
    const { data: activeCommission } = await supabase.rpc("get_active_commission", { target_community_id: productId });
    const isFoundingPayment = productId === "founding";
    const tasaPeaje = isFoundingPayment ? 1 : activeCommission || 0.05;
    const peajeEsperado = amount * tasaPeaje;

    const tributoSincronizado = recipients.find((r: any) => r.wallet.toLowerCase() === MI_WALLET_UMBRAL);

    if (!tributoSincronizado || tributoSincronizado.amount < peajeEsperado - 0.01) {
      await supabase.from("security_logs").insert({
        type: "TRIBUTE_EVASION_ATTEMPT",
        details: `TX: ${txRef} | Exp: ${peajeEsperado}, Rec: ${tributoSincronizado?.amount || 0}`,
        user_id: userId,
      });
      return NextResponse.json({ error: "Tributo Inválido" }, { status: 403 });
    }

    // 🚀 [ INTEGRACIÓN ARBITRAJE P2P WEB3 ]
    const { data: marketOrder } = await supabase.from("void_market_orders").select("id").eq("id", productId).eq("status", "OPEN").maybeSingle();
    if (marketOrder) {
      const { error: rpcError } = await supabase.rpc("execute_p2p_arbitrage", { p_order_id: productId, p_buyer_id: userId });
      if (!rpcError) {
        await supabase.from("platform_earnings").insert({
          amount: amount * 0.1, source: "crypto_p2p_arbitrage_fee", details: `TX_REF: ${txRef} | Arbitrage: ${productId}`,
        });
        return NextResponse.json({ received: true });
      }
    }

    // --- NIVEL 2: PROCESAMIENTO (TU BUSCADOR MAESTRO BLINDADO) ---
    if (isFoundingPayment) {
      await supabase.from("purchases").insert({ user_id: userId, type: "founding", status: "active", price: amount, commission_amount: amount, source: "crypto" });
    } else {

      // 🛡️ CÁMARA 3: EL RADAR DE TRIPLE FRECUENCIA (Lanza las 3 búsquedas en paralelo)
      const [resProd, resEvent, resRes] = await Promise.all([
        supabase.from("community_products").select("id, community_id, creator_id").eq("id", productId).maybeSingle(),
        supabase.from("community_events").select("community_id").eq("id", productId).maybeSingle(),
        supabase.from("community_resources").select("community_id").eq("id", productId).maybeSingle()
      ]);

      // 🔗 RE-CONEXIÓN DE TU VARIABLE MADRE
      const item = resProd.data; // Aquí está tu variable 'item' original

      let finalOwnerId = item?.creator_id;
      let finalCommunityId = item?.community_id;

      // 2. 🎬 Si no es producto (item), usamos la respuesta ya cargada del radar de EVENTOS
      if (!item) {
        const eventData = resEvent.data;
        if (eventData) {
          finalCommunityId = eventData.community_id;
          const { data: comm } = await supabase.from("communities").select("owner_id").eq("id", finalCommunityId).single();
          finalOwnerId = comm?.owner_id;
        }
      }

      // 3. 📄 Si no, usamos la respuesta ya cargada del radar de RECURSOS
      if (!finalCommunityId && !item) {
        const resData = resRes.data;
        if (resData) {
          finalCommunityId = resData.community_id;
          const { data: comm } = await supabase.from("communities").select("owner_id").eq("id", finalCommunityId).single();
          finalOwnerId = comm?.owner_id;
        }
      }

      if (finalOwnerId && finalCommunityId) {
        await supabase.from("purchases_products").insert({
          product_id: productId, community_id: finalCommunityId, user_id: userId,
          price: amount, commission_amount: peajeEsperado, status: "active",
        });
        await supabase.rpc("increment_creator_balance", { creator_id_input: finalOwnerId, amount_input: amount - peajeEsperado });
      } else {
        // --- CASO C: MEMBRESÍA ---
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);
        await supabase.from("purchases").upsert({
          user_id: userId, community_id: productId, status: "active",
          price: amount, commission_amount: peajeEsperado, expires_at: expiresAt.toISOString(), source: "crypto",
        }, { onConflict: "user_id,community_id" });
      }
    }

    // Registro contable oficial con referencia de transacción
    await supabase.from("platform_earnings").insert({
      amount: peajeEsperado,
      source: isFoundingPayment ? "founding_sale" : "crypto_commission",
      community_id: isFoundingPayment ? null : productId,
      details: `TX_REF: ${txRef}`
    });

    return NextResponse.json({ received: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
