import "./globals.css"; // Debe ser la línea 1
import { AuthProvider } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import Header from "./components/Header";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      {/* Añadimos 'antialiased' para mejorar la fuente y asegurar que Tailwind tome el body */}
      <body className="antialiased bg-[#050505] text-white">
        <LanguageProvider>
          <AuthProvider>
            <Header />
            <main>{children}</main>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
