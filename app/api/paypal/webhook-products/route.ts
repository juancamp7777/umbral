import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(req: NextRequest) {
  const body = await req.json();

  console.log("📦 Product webhook:", body.event_type);

  if (body.event_type === "PAYMENT.CAPTURE.COMPLETED") {
    const capture = body.resource;

    const orderId = capture.supplementary_data?.related_ids?.order_id;
    const captureId = capture.id;

    const [productId, userId] = capture.custom_id.split("|");
    const price = Number(capture.amount?.value || 0);

    if (!productId || !userId) return NextResponse.json({ ok: true });

    const { data: product } = await supabase
      .from("community_products")
      .select("community_id")
      .eq("id", productId)
      .single();

    if (!product) return NextResponse.json({ ok: true });
    // Obtener creador del producto
    const { data: productData } = await supabase
      .from("community_products")
      .select("creator_id")
      .eq("id", productId)
      .single();

    if (productData) {
      await supabase.rpc("increment_creator_balance", {
        creator_id_input: productData.creator_id,
        amount_input: price,
      });
    }

    await supabase.from("purchases_products").insert({
      product_id: productId,
      community_id: product.community_id,
      user_id: userId, // 🔥 AHORA SÍ
      paypal_order_id: orderId,
      paypal_capture_id: captureId,
      price,
      status: "active",
    });
  }

  return NextResponse.json({ received: true });
}
