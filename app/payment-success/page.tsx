"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function PaymentSuccessPage() {
  const params = useSearchParams();
  const [loading, setLoading] = useState(true);

  const orderId = params.get("token");

  useEffect(() => {
    async function verifyPayment() {
      // 👉 Esperamos un poco para dar tiempo al webhook
      await new Promise((res) => setTimeout(res, 2000));

      setLoading(false);
    }

    verifyPayment();
  }, []);

  return (
    <main className="payment-result">
      {loading ? (
        <>
          <h1>Confirmando tu acceso…</h1>
          <p>Un momento mientras activamos tu compra.</p>
        </>
      ) : (
        <>
          <h1>Pago exitoso 🎉</h1>

          <p>Tu acceso fue activado correctamente.</p>

          <Link href="/dashboard" className="button-primary">
            Ir a mi dashboard
          </Link>
        </>
      )}
    </main>
  );
}
