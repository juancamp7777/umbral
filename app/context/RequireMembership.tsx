"use client";
import { useAuth } from "@/context/AuthContext";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { FREEMIUM_COMMUNITIES } from "@/lib/config";

export default function RequireMembership({
  children,
  communityId,
  price = "29.00", // Precio por defecto
}: {
  children: React.ReactNode;
  communityId: string;
  price?: string;
}) {
  const { user, role, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(true);

  useEffect(() => {
    async function checkPurchase() {
      if (!user) {
        setHasAccess(false);
        setCheckingAccess(false);
        return;
      }

      // 1. Si es Admin o el Creador de la comunidad, acceso total
      if (role === "admin" || role === "creator") {
        setHasAccess(true);
        setCheckingAccess(false);
        return;
      }

      // 🎛️ FREEMIUM: comunidades gratis para todo usuario logueado (maquinaria de pago intacta)
      if (FREEMIUM_COMMUNITIES) {
        setHasAccess(true);
        setCheckingAccess(false);
        return;
      }

      // 2. Si es Miembro, verificamos si ya pagó esta comunidad específica
      const { data } = await supabase
        .from("purchases")
        .select("*")
        .eq("user_id", user.id)
        .eq("community_id", communityId)
        .eq("status", "active")
        .single();

      setHasAccess(!!data);
      setCheckingAccess(false);
    }

    if (!isLoading) {
      checkPurchase();
    }
  }, [user, role, isLoading, communityId]);

  if (isLoading || checkingAccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500">
          Sincronizando Umbral...
        </p>
      </div>
    );
  }

  // SI TIENE ACCESO: Mostramos el contenido (Posts, productos, etc.)
  if (hasAccess) {
    return <>{children}</>;
  }

  // SI NO TIENE ACCESO: Mostramos el Paywall de Diamante 💎
  return (
    <div className="relative overflow-hidden rounded-[40px] border border-white/10 bg-black/40 backdrop-blur-3xl p-12 text-center my-10">
      <div className="absolute -top-20 -left-20 w-64 h-64 bg-blue-600/20 rounded-full blur-[100px]"></div>

      <div className="relative z-10">
        <span className="text-6xl mb-6 block drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]">
          💎
        </span>
        <h2 className="text-3xl font-black italic uppercase tracking-tighter mb-4 text-white">
          Contenido Bajo Umbral
        </h2>
        <p className="text-gray-400 text-xs uppercase tracking-widest font-bold mb-8 max-w-sm mx-auto leading-relaxed">
          Esta comunidad requiere una llave de acceso activa para visualizar sus
          secretos y productos.
        </p>

        <button
          onClick={() => {
            if (!user) {
              // Si no está logueado, lo mandamos a registrarse
              router.push(
                `/register?redirect=${pathname}&commId=${communityId}&price=${price}`,
              );
            } else {
              // Si está logueado, al checkout de PayPal
              router.push(`/membership?price=${price}&commId=${communityId}`);
            }
          }}
          className="bg-blue-600 hover:bg-blue-500 text-white font-black uppercase italic px-10 py-4 rounded-full text-xs tracking-widest transition-all hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(147,51,234,0.3)]"
        >
          Adquirir Acceso — ${price} USD
        </button>

        <p className="mt-8 text-[9px] text-gray-600 uppercase font-black tracking-[0.3em]">
          Pago único • Acceso Vitalicio • Protocolo Seguro
        </p>
      </div>
    </div>
  );
}
