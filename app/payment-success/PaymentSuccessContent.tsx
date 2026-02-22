"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

export default function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug");

  return (
    <div className="flex flex-col items-center justify-center p-6 text-center">
      <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center text-4xl mb-8 animate-bounce shadow-[0_0_40px_rgba(37,99,235,0.4)]">
        ⚡
      </div>
      <h1 className="text-5xl font-black uppercase italic tracking-tighter mb-4">
        Acceso Sincronizado
      </h1>
      <p className="text-gray-500 uppercase tracking-[0.3em] text-[10px] mb-12">
        Has desbloqueado la autoridad en este umbral.
      </p>

      <Link
        href={slug ? `/${slug}` : "/dashboard"}
        className="bg-white text-black px-12 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-600 hover:text-white transition-all duration-500"
      >
        INGRESAR Y PUBLICAR AHORA
      </Link>
    </div>
  );
}
