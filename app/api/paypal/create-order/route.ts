import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { MASTER_PAYPAL_EMAIL, findCreatorSale, getCommissionStatus } from "@/lib/commission-server";

// Órdenes propias de Umbral (no son ventas de un creador): su lógica va aparte.
const PLATFORM_ORDER_PREFIXES = ["PREDATOR|", "IA_ENERGY|", "WHITELABEL|", "COMMISSION|", "EXTRA_NODE|"];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // ⚡ ATRAPAMOS EL CORREO DIRECTO DESDE EL FRONTEND
    const { productId, userId, amount, custom_id, creatorEmail, offer_id } = body;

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
    if (typeof custom_id !== "string" || !custom_id.includes("|")) {
      return NextResponse.json({ error: "TIPO_DE_PAGO_DESCONOCIDO" }, { status: 400 });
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
    // 🧱 Nodo extra (comunidad número 6 en adelante): $10 fijos, a la cuenta de Umbral.
    if (typeof custom_id === "string" && custom_id.startsWith("EXTRA_NODE|")) {
      finalAmountNum = 10;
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

      // 🤝 Descuento negociado con energía: solo si la oferta guardada es de este usuario, de este
      // producto, sigue abierta y aún tiene la energía. La energía se descuenta al confirmar el pago.
      if (typeof offer_id === "string" && UUID_RE.test(offer_id) && creatorSale.isProduct) {
        const [{ data: offer }, { data: vault }] = await Promise.all([
          supabase.from("negotiated_offers").select("id, user_id, product_id, price, energy, status, expires_at").eq("id", offer_id).maybeSingle(),
          supabase.from("vault").select("energy").eq("user_id", user.id).maybeSingle(),
        ]);
        const valid =
          offer && offer.user_id === user.id && offer.product_id === saleId && offer.status === "open" &&
          Date.parse(offer.expires_at) > Date.now() && Number(vault?.energy || 0) >= Number(offer.energy) &&
          Number(offer.price) > 0;
        if (!valid) return NextResponse.json({ error: "OFERTA_VENCIDA" }, { status: 400 });
        finalAmountNum = Number(offer.price);
        finalCustomId = `${saleId}|${user.id}|${directToCreator ? "D" : ""}|${offer.id}`;
      }

      if (directToCreator) {
        const status = await getCommissionStatus(supabase, creatorSale.ownerId);
        if (status?.blocked) {
          return NextResponse.json({ error: "CREADOR_CON_COMISION_PENDIENTE" }, { status: 403 });
        }
      }
    } else if (typeof custom_id === "string" && !isPlatformOrder) {
      // ⚡ Compra P2P de energía: precio de la orden y destino Umbral (lo dice la base de datos).
      const { data: p2pOrder } = UUID_RE.test(saleId)
        ? await supabase.from("void_market_orders").select("id, price_usd").eq("id", saleId).eq("status", "OPEN").maybeSingle()
        : { data: null };
      if (!p2pOrder || !(Number(p2pOrder.price_usd) > 0)) {
        // Ningún otro tipo de pago se cobra por aquí: así nadie paga por algo que no se entrega.
        return NextResponse.json({ error: "TIPO_DE_PAGO_DESCONOCIDO" }, { status: 400 });
      }
      finalAmountNum = Number(p2pOrder.price_usd);
      payeeEmail = MASTER_PAYPAL_EMAIL;
      finalCustomId = `${saleId}|${user.id}`;
    }

    if (isPlatformOrder) payeeEmail = MASTER_PAYPAL_EMAIL;
    if (!(finalAmountNum > 0) || !Number.isFinite(finalAmountNum)) {
      return NextResponse.json({ error: "MONTO_INVALIDO" }, { status: 400 });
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
