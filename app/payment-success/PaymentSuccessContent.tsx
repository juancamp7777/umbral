"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  // Aunque ya no lo usemos para el Link, lo mantenemos por si quieres mostrar
  // un mensaje personalizado como "Bienvenido a [slug]"
  const slug = searchParams.get("slug");

  return (
    <div className="flex flex-col items-center justify-center p-6 text-center">
      <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center text-4xl mb-8 animate-bounce shadow-[0_0_50px_rgba(37,99,235,0.6)]">
        ⚡
      </div>

      <h1 className="text-5xl md:text-6xl font-black uppercase italic tracking-tighter mb-4">
        Acceso Sincronizado
      </h1>

      <p className="text-gray-500 uppercase tracking-[0.4em] text-[10px] font-bold mb-12 max-w-sm leading-relaxed">
        Tu autoridad ha sido establecida. Ahora tienes el poder de fundar tu
        propio espacio en el umbral.
      </p>

      <Link
        href="/creator/new-community"
        className="bg-white text-black px-12 py-5 rounded-2xl font-black uppercase text-xs tracking-[0.2em] hover:bg-blue-600 hover:text-white transition-all duration-500 transform hover:scale-105 active:scale-95 shadow-xl"
      >
        FUNDAR MI UMBRAL AHORA
      </Link>

      <p className="mt-8 text-[9px] text-white/20 uppercase tracking-widest font-bold">
        Transmisión verificada por protocolo PayPal Live
      </p>
    </div>
  );
}
