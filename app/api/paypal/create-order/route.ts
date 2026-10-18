import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // ⚡ ATRAPAMOS EL CORREO DIRECTO DESDE EL FRONTEND
    const { productId, userId, amount, custom_id, creatorEmail } = body;

    // 1. VALIDACIÓN DE IDENTIDAD SOBERANA
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const authHeader = req.headers.get("Authorization");
    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader?.replace("Bearer ", "") || "");

    if (authError || !user || user.id !== userId) {
      return NextResponse.json({ error: "IDENTIDAD_NO_SINCRONIZADA" }, { status: 401 });
    }

    if (!creatorEmail) {
      return NextResponse.json({ error: "FALTA_CORREO_RECEPTOR" }, { status: 400 });
    }

    // 2. CONEXIÓN CON PAYPAL
    const base = "https://api-m.paypal.com";
    const auth = Buffer.from(`${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}:${process.env.PAYPAL_SECRET}`).toString("base64");
    const tokenRes = await fetch(`${base}/v1/oauth2/token`, {
      method: "POST",
      body: "grant_type=client_credentials",
      headers: { Authorization: `Basic ${auth}` },
    });
    const { access_token: accessToken } = await tokenRes.json();

    // 🎯 Precio fijo server-side para la herramienta de lujo (evita manipulación del cliente)
    let finalAmountNum = parseFloat(amount);
    if (typeof custom_id === "string" && custom_id.startsWith("PREDATOR|")) {
      finalAmountNum = 29;
    }
    // 🎯 Precio fijo server-side para recargas de energía IA (tiers válidos: 9/29/99).
    // Evita manipulación del cliente y garantiza que el monto caiga en el rango que el webhook abona.
    if (typeof custom_id === "string" && custom_id.startsWith("IA_ENERGY|")) {
      const a = parseFloat(amount);
      if (a >= 98) finalAmountNum = 99;
      else if (a >= 28 && a < 40) finalAmountNum = 29;
      else finalAmountNum = 9;
    }
    // 🏷️ Precio fijo server-side para el white-label.
    if (typeof custom_id === "string" && custom_id.startsWith("WHITELABEL|")) {
      finalAmountNum = 49;
    }
    const finalAmount = finalAmountNum.toFixed(2);
    const isAdminDest = creatorEmail === "juancampos77774444@gmail.com";

    // 3. ORDEN LIMPIA (SHADOW TOLL MODEL): El 100% va al creador.
    // Supabase ya está registrando su deuda de 5% en la tabla purchases_products.
    const orderPayload: any = {
      intent: "CAPTURE",
      purchase_units: [{
        reference_id: productId,
        custom_id: custom_id,
        amount: { currency_code: "USD", value: finalAmount },
      }],
      payment_source: {
        paypal: { experience_context: { brand_name: "UMBRAL", user_action: "PAY_NOW" } }
      }
    };

    // ⚖️ Enrutamos el dinero al creador si no es un pago a la cuenta maestra
    if (!isAdminDest) {
      orderPayload.purchase_units[0].payee = { email_address: creatorEmail };
    }

    // 4. DISPARO
    const orderRes = await fetch(`${base}/v2/checkout/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify(orderPayload),
    });

    const orderData = await orderRes.json();
    return orderData.id 
      ? NextResponse.json({ id: orderData.id }) 
      : NextResponse.json({ error: "PAYPAL_REJECT", details: orderData }, { status: 400 });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
