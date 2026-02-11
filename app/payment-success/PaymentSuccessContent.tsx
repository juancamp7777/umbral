"use client";

import { useSearchParams } from "next/navigation";

export default function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  return (
    <div style={{ padding: "40px" }}>
      <h1>Pago exitoso 🎉</h1>
      <p>Token de orden: {token}</p>
      <p>Tu acceso será activado en segundos.</p>
    </div>
  );
}
