import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

// Usamos la llave maestra para lectura profunda de búnker
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, productId } = body;
    const energyToBurn = Math.max(0, Math.floor(Number(body?.energyToBurn || 0)));

    // 🛡️ 1. VALIDACIÓN DE IDENTIDAD SOBERANA
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") || ""
    );

    if (authError || !user || user.id !== userId) {
      return NextResponse.json({ error: "IDENTIDAD NO SINCRONIZADA" }, { status: 401 });
    }

    // 🔍 2. RECOLECCIÓN DE DATOS DEL NODO
    const [productRes, vaultRes] = await Promise.all([
      supabaseAdmin.from("community_products").select("*").eq("id", productId).single(),
      supabaseAdmin.from("vault").select("energy").eq("user_id", userId).maybeSingle()
    ]);

    if (productRes.error || !productRes.data) {
      return NextResponse.json({ error: "Suministro no detectado" }, { status: 404 });
    }

    const userEnergy = vaultRes.data?.energy || 0;
    const basePrice = productRes.data.price;

    // 🛡️ 3. COMPROBACIÓN DE RESERVAS
    if (energyToBurn > userEnergy) {
      return NextResponse.json({ 
        error: "RESERVAS INSUFICIENTES", 
        message: `Intentas quemar ${energyToBurn}⚡ pero solo posees ${userEnergy}⚡.` 
      }, { status: 400 });
    }

    // 🧬 4. LÓGICA DE NEGOCIACIÓN DINÁMICA
    // Ratio: 100⚡ = $1 USD
    const discountRequested = Math.max(0, energyToBurn / 100);
    const minPriceAllowed = basePrice * 0.3; // Suelo del 30%

    let negotiatedPrice = basePrice - discountRequested;
    
    // Si el descuento supera el límite, capamos el precio y recalculamos la energía necesaria
    let finalEnergyToBurn = energyToBurn;
    if (negotiatedPrice < minPriceAllowed) {
      negotiatedPrice = minPriceAllowed;
      // Opcional: Podríamos devolverle el excedente de energía, pero Umbral es cruel. 
      // Calculamos la energía exacta para el 30% para ser justos:
      finalEnergyToBurn = Math.min(energyToBurn, (basePrice - minPriceAllowed) * 100);
    }

    // 🧠 5. DIRECTIVA DE IA (Personalidad Adaptativa)
    let aiMessage = "";
    if (energyToBurn === 0) {
      aiMessage = "Detecto una firma de energía pasiva. El precio estándar es la única ruta.";
    } else if (negotiatedPrice === minPriceAllowed) {
      aiMessage = `Límite de fricción alcanzado. Acepto ${Math.floor(finalEnergyToBurn)}⚡ por el acceso máximo. Trato cerrado.`;
    } else {
      aiMessage = `Sacrificio aceptado. Reduciendo carga fiat a $${negotiatedPrice.toFixed(2)}. ¿Sincronizar?`;
    }

    // 💰 6. CÁLCULO DE PEAJE (UMBRAL FEE 5%)
    negotiatedPrice = Math.round(negotiatedPrice * 100) / 100;
    const umbralFee = negotiatedPrice * 0.05;

    // 🤝 7. OFERTA GUARDADA (30 min): el servidor cobra este precio en PayPal y la energía se
    // descuenta solo cuando el pago se confirma. Sin oferta guardada, el descuento no existía.
    let offerId: string | null = null;
    const energyUsed = Math.floor(finalEnergyToBurn);
    if (energyUsed > 0 && negotiatedPrice > 0 && negotiatedPrice < basePrice) {
      const { data: offer } = await supabaseAdmin
        .from("negotiated_offers")
        .insert({
          user_id: user.id,
          product_id: productId,
          base_price: basePrice,
          price: negotiatedPrice,
          energy: energyUsed,
          expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        })
        .select("id")
        .single();
      offerId = offer?.id || null;
    }

    return NextResponse.json({
      success: true,
      summary: {
        basePrice,
        negotiatedPrice: Number(negotiatedPrice.toFixed(2)),
        total: Number(negotiatedPrice.toFixed(2)),
        offerId,
        energyRequired: Math.floor(finalEnergyToBurn),
        aiDirective: aiMessage,
        feeExfil: umbralFee.toFixed(2) // El 5% que se queda la plataforma
      }
    });

  } catch (error: any) {
    console.error("🔥 FALLO EN LA MATRIZ DE NEGOCIACIÓN:", error.message);
    return NextResponse.json({ error: "Error en el motor de exfiltración" }, { status: 500 });
  }
}
