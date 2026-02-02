"use client";

import Script from "next/script";
import { useEffect } from "react";
import { useLang } from "../context/LanguageContext";

declare global {
  interface Window {
    paypal: any;
  }
}

export default function MembershipPage() {
  const { t } = useLang();

  useEffect(() => {
    const interval = setInterval(() => {
      if (!window.paypal) return;

      clearInterval(interval);

      window.paypal.Buttons({
        style: {
          layout: "vertical",
          color: "blue",
          shape: "pill",
          label: "subscribe",
        },
        createSubscription(_: any, actions: any) {
          return actions.subscription.create({
            plan_id: "P-2BR930629W6318011NF5YDGA",
          });
        },
      }).render("#paypal-button-container");
    }, 300);

    return () => clearInterval(interval);
  }, []);

  return (
    <main className="membership-page">
      <section className="membership-hero">
        <h1>Acceso premium a Umbral</h1>
        <p className="membership-intro">
          Accede a comunidades cerradas, debates profundos y contenido curado
          por personas que saben de lo que hablan.
        </p>
      </section>

      <section className="membership-box">
        <div className="membership-plan">
          <h2>Membresía mensual</h2>
          <p className="membership-price">$29 USD / mes</p>

          <ul className="membership-list">
            <li>✦ Acceso a comunidades premium</li>
            <li>✦ Publicaciones exclusivas</li>
            <li>✦ Comentarios y debates privados</li>
            <li>✦ Sin ruido ni spam</li>
            <li>✦ Cancela cuando quieras</li>
          </ul>

          <Script
            src={`https://www.paypal.com/sdk/js?client-id=${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}&vault=true&intent=subscription`}
            strategy="afterInteractive"
          />

          <div id="paypal-button-container" />

          <p className="membership-note">
            Puedes cancelar tu suscripción en cualquier momento.
          </p>
        </div>
      </section>
    </main>
  );
}
