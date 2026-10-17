"use client";

import Link from "next/link";

export default function PaymentCancelPage() {
  return (
    <main className="payment-result">
      <h1>Pago cancelado</h1>

      <p>Puedes intentarlo nuevamente cuando quieras.</p>

      <Link href="/dashboard" className="button-primary">
        Volver al dashboard
      </Link>
    </main>
  );
}
