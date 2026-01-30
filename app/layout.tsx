import "./globals.css";
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import Header from "./components/Header";
import Script from "next/script";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        {/* PayPal SDK */}
        <Script
          src={`https://www.paypal.com/sdk/js?client-id=${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}&vault=true&intent=subscription`}
          strategy="afterInteractive"
        />

        <LanguageProvider>
          <AuthProvider>
            <Header />
            {children}
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

