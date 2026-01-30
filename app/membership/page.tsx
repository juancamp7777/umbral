"use client";

import Script from "next/script";
import { useEffect } from "react";

declare global {
  interface Window {
    paypal: any;
  }
}

export default function MembershipPage() {
  useEffect(() => {
    const interval = setInterval(() => {
      if (!window.paypal) return;

      clearInterval(interval); // 👈 importante

      window.paypal.Buttons({
        style: {
          layout: "vertical",
          color: "blue",
          shape: "pill",
          label: "subscribe",
        },

        createSubscription(data: any, actions: any) {
          return actions.subscription.create({
            plan_id: "P-2BR930629W6318011NF5YDGA", // placeholder por ahora
          });
        },

        onApprove(data: any) {
          console.log("Suscripción aprobada:", data);
          alert("PayPal conectado correctamente ✅");
        },

        onError(err: any) {
          console.error("Error PayPal:", err);
        },
      }).render("#paypal-button-container");
    }, 300);

    return () => clearInterval(interval);
  }, []);

  return (
    <main className="membership-page">
      <section className="membership-hero">
        <h1>Entrar a Umbral</h1>
        <p className="membership-intro">
          Umbral es un espacio cuidado.  
          Aquí no se consume contenido: se construye conocimiento en comunidad.
        </p>
      </section>

      <section className="membership-box">
        <div className="membership-plan">
          <h2>Membresía Umbral</h2>
          <p className="membership-price">$29 USD / mes</p>

          <ul className="membership-list">
            <li>✳ Acceso completo a todas las comunidades</li>
            <li>✳ Participación real en conversaciones</li>
            <li>✳ Contenido creado por personas reales</li>
            <li>✳ Apoyo directo a los creadores</li>
            <li>✳ Un ecosistema justo y sin ruido</li>
          </ul>

          {/* SDK DE PAYPAL */}
          <Script
            src={`https://www.paypal.com/sdk/js?client-id=${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}&vault=true&intent=subscription`}
            strategy="afterInteractive"
          />

          {/* BOTÓN */}
          <div id="paypal-button-container" />

          <p className="membership-note">
            Cancela cuando quieras.  
            Aquí no se venden promesas, se construyen procesos reales.
          </p>
        </div>
      </section>
    </main>
  );
}
