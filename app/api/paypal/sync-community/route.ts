import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Inicializar Supabase con Service Role para saltar el RLS y escribir el ID
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(req: NextRequest) {
  try {
    const { communityId, price, title } = await req.json();
    const base = "https://api-m.paypal.com"; // URL de Producción

    // 1. OBTENER TOKEN DE PAYPAL
    const auth = Buffer.from(
      `${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}:${process.env.PAYPAL_SECRET}`,
    ).toString("base64");
    const tokenRes = await fetch(`${base}/v1/oauth2/token`, {
      method: "POST",
      body: "grant_type=client_credentials",
      headers: { Authorization: `Basic ${auth}` },
    });
    const { access_token } = await tokenRes.json();

    // 2. CREAR PRODUCTO (Si no existe, PayPal lo pide para el Plan)
    const prodRes = await fetch(`${base}/v1/catalogs/products`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: `Membresía: ${title}`,
        type: "SERVICE",
        category: "SOFTWARE",
      }),
    });
    const product = await prodRes.json();

    // 3. CREAR PLAN DE SUSCRIPCIÓN DINÁMICO
    const planRes = await fetch(`${base}/v1/billing/plans`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        product_id: product.id,
        name: `Plan Mensual: ${title}`,
        billing_cycles: [
          {
            frequency: { interval_unit: "MONTH", interval_count: 1 },
            tenure_type: "REGULAR",
            sequence: 1,
            total_cycles: 0, // Infinito hasta cancelar
            pricing_scheme: {
              fixed_price: { value: price.toString(), currency_code: "USD" },
            },
          },
        ],
        payment_preferences: {
          auto_bill_outstanding: true,
          payment_failure_threshold: 3,
        },
      }),
    });
    const plan = await planRes.json();

    // 4. INYECTAR EN SUPABASE AUTOMÁTICAMENTE
    const { error } = await supabase
      .from("communities")
      .update({ paypal_plan_id: plan.id })
      .eq("id", communityId);

    if (error) throw error;

    return NextResponse.json({ success: true, planId: plan.id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}