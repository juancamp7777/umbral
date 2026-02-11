import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { productId, price, userId } = await req.json(); // 👈 ahora sí existe

  const base = "https://api-m.paypal.com";

  const tokenRes = await fetch(
    `${process.env.NEXT_PUBLIC_SITE_URL}/api/paypal/token`,
  );
  const tokenData = await tokenRes.json();
  const accessToken = tokenData.access_token;

  const orderRes = await fetch(`${base}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          amount: {
            currency_code: "USD",
            value: price.toString(),
          },
          custom_id: `${productId}|${userId}`, // ✅ ahora sí
        },
      ],
      application_context: {
        return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/payment-success`,
        cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/payment-cancel`,
      },
    }),
  });

  const order = await orderRes.json();
  const approvalLink = order.links.find((l: any) => l.rel === "approve")?.href;

  return NextResponse.json({ approvalUrl: approvalLink });
}
