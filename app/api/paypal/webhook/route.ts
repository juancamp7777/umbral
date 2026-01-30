import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();

  console.log("🔔 PayPal Webhook recibido:", body.event_type);

  switch (body.event_type) {
    case "BILLING.SUBSCRIPTION.ACTIVATED":
      // 👉 activar membresía en tu DB
      break;

    case "BILLING.SUBSCRIPTION.CANCELLED":
      // 👉 desactivar membresía
      break;

    case "PAYMENT.SALE.COMPLETED":
      // 👉 registrar pago exitoso
      break;

    case "PAYMENT.SALE.DENIED":
      // 👉 marcar fallo
      break;
  }

  return NextResponse.json({ received: true });
}
