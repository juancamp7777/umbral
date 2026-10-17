import { supabase } from "./supabaseClient";

export const checkAccessStatus = async (communityId: string) => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { status: "BLOCKED", daysLeft: 0, hasAccess: false };

    // 1. VERIFICACIÓN DE AUTORIDAD: ¿Es el dueño?
    const { data: community } = await supabase
      .from("communities")
      .select("owner_id")
      .eq("id", communityId)
      .single();

    if (community?.owner_id === user.id) {
      return { status: "ACTIVE", daysLeft: 999, hasAccess: true };
    }

    // 2. CONSULTA DE COMPRA (Tu lógica original optimizada)
    const { data: purchase, error } = await supabase
      .from("purchases")
      .select("expires_at")
      .eq("community_id", communityId)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (error || !purchase)
      return { status: "BLOCKED", daysLeft: 0, hasAccess: false };

    const now = new Date().getTime();
    const expiry = new Date(purchase.expires_at).getTime();

    // 7 días en milisegundos: 604800000
    const gracePeriodEnd = expiry + 7 * 24 * 60 * 60 * 1000;

    if (now <= expiry) {
      return { status: "ACTIVE", daysLeft: 0, hasAccess: true };
    } else if (now <= gracePeriodEnd) {
      // Cálculo de días restantes de gracia con precisión de milisegundos
      const diffDays = Math.max(
        0,
        Math.ceil((gracePeriodEnd - now) / (1000 * 60 * 60 * 24)),
      );
      return { status: "GRACE", daysLeft: diffDays, hasAccess: true };
    }

    return { status: "BLOCKED", daysLeft: 0, hasAccess: false };
  } catch (err) {
    console.error("⚠️ Error en el control de acceso:", err);
    return { status: "BLOCKED", daysLeft: 0, hasAccess: false };
  }
};
