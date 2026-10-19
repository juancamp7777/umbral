import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { MASTER_PAYPAL_EMAIL, findCreatorSale, getCommissionStatus } from "@/lib/commission-server";

// Órdenes propias de Umbral (no son ventas de un creador): su lógica va aparte.
const PLATFORM_ORDER_PREFIXES = ["PREDATOR|", "IA_ENERGY|", "WHITELABEL|", "COMMISSION|", "EXTRA_NODE|"];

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

    let payeeEmail: string = creatorEmail;
    let finalCustomId = custom_id;
    let referenceId = productId;
    const isPlatformOrder =
      typeof custom_id === "string" && PLATFORM_ORDER_PREFIXES.some((p) => custom_id.startsWith(p));

    // 💸 PAGO DE COMISIÓN de un creador a Umbral: monto, destino y custom_id los pone el servidor.
    if (typeof custom_id === "string" && custom_id.startsWith("COMMISSION|")) {
      const status = await getCommissionStatus(supabase, user.id);
      const pending = Number(status?.pending || 0);
      if (!(pending > 0)) {
        return NextResponse.json({ error: "SIN_COMISION_PENDIENTE" }, { status: 400 });
      }
      finalAmountNum = pending;
      payeeEmail = MASTER_PAYPAL_EMAIL;
      finalCustomId = `COMMISSION|${user.id}`;
    }

    // 🛒 VENTA DE UN CREADOR (producto, recurso o evento). El webhook entrega el acceso según el
    // PRIMER campo del custom_id, así que la venta se identifica por ese campo. Destino, precio y
    // custom_id los pone el servidor con datos de la base de datos, no del navegador. Si la plata
    // va directo al creador, se marca la orden ("|D") para que el webhook anote la comisión que le
    // debe a Umbral, y se aplica la regla de bloqueo.
    const saleId = typeof custom_id === "string" ? custom_id.split("|")[0] : "";
    const creatorSale = isPlatformOrder ? null : await findCreatorSale(supabase, saleId);
    if (creatorSale) {
      const directToCreator =
        !!creatorSale.paypalEmail && creatorSale.paypalEmail.toLowerCase() !== MASTER_PAYPAL_EMAIL;
      payeeEmail = directToCreator ? (creatorSale.paypalEmail as string) : MASTER_PAYPAL_EMAIL;
      finalCustomId = `${saleId}|${user.id}${directToCreator ? "|D" : ""}`;
      referenceId = saleId;
      // Precio real del producto: nadie puede pagar menos editando la página.
      if (creatorSale.price > 0) finalAmountNum = creatorSale.price;

      if (directToCreator) {
        const status = await getCommissionStatus(supabase, creatorSale.ownerId);
        if (status?.blocked) {
          return NextResponse.json({ error: "CREADOR_CON_COMISION_PENDIENTE" }, { status: 403 });
        }
      }
    } else if (typeof custom_id === "string" && !isPlatformOrder) {
      // Solo el servidor puede marcar una venta como "pagada directo al creador" (3er campo).
      finalCustomId = custom_id.split("|").slice(0, 2).join("|");
    }

    const finalAmount = finalAmountNum.toFixed(2);
    const isAdminDest = payeeEmail === MASTER_PAYPAL_EMAIL;

    // 3. ORDEN: en ventas de creadores el 100% va a su PayPal y su comisión queda anotada como
    // deuda (creator_commission_ledger); la paga desde su panel y el sistema lo verifica con PayPal.
    const orderPayload: any = {
      intent: "CAPTURE",
      purchase_units: [{
        reference_id: referenceId,
        custom_id: finalCustomId,
        amount: { currency_code: "USD", value: finalAmount },
      }],
      payment_source: {
        paypal: { experience_context: { brand_name: "UMBRAL", user_action: "PAY_NOW" } }
      }
    };

    // ⚖️ Enrutamos el dinero al creador si no es un pago a la cuenta maestra
    if (!isAdminDest) {
      orderPayload.purchase_units[0].payee = { email_address: payeeEmail };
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
