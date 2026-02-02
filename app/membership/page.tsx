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

        onApprove() {
          alert(t.subscriptionSuccess);
        },

        onError(err: any) {
          console.error(err);
        },
      }).render("#paypal-button-container");
    }, 300);

    return () => clearInterval(interval);
  }, [t]);

 return (
  <main className="membership-page">
    <section className="membership-hero">
      <h1>{t.membershipTitle}</h1>
      <p className="membership-intro">{t.membershipIntro}</p>
    </section>

    <section className="membership-box">
      <div className="membership-plan">
        <h2>{t.membershipPlan}</h2>
        <p className="membership-price">$29 USD / month</p>

        <ul className="membership-list">
          <li><span className="marker">✦</span>{t.benefit1}</li>
          <li><span className="marker">✦</span>{t.benefit2}</li>
          <li><span className="marker">✦</span>{t.benefit3}</li>
          <li><span className="marker">✦</span>{t.benefit4}</li>
          <li><span className="marker">✦</span>{t.benefit5}</li>
        </ul>

        <Script
          src={`https://www.paypal.com/sdk/js?client-id=${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}&vault=true&intent=subscription`}
          strategy="afterInteractive"
        />

        <div id="paypal-button-container" />

        <p className="membership-note">{t.cancelNote}</p>
      </div>
    </section>
  </main>
);
