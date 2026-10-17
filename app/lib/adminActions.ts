import { supabase } from "./supabaseClient";

export async function getGlobalFinances() {
  // 1. Traemos los números totales y los últimos 10 registros con el nombre de la comunidad
  const { data, error } = await supabase
    .from("purchases")
    .select(
      `
      price, 
      platform_fee, 
      creator_revenue, 
      created_at,
      user_id,
      community_id,
      communities ( title )
    `,
    )
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (error)
    return { totalVolume: 0, totalFees: 0, totalToPay: 0, recentPayments: [] };

  const totalVolume = data.reduce((acc, curr) => acc + (curr.price || 0), 0);
  const totalFees = data.reduce(
    (acc, curr) => acc + (curr.platform_fee || 0),
    0,
  );
  const totalToPay = data.reduce(
    (acc, curr) => acc + (curr.creator_revenue || 0),
    0,
  );

  // Formateamos los pagos recientes para que sean fáciles de leer
  const recentPayments = data.slice(0, 10).map((p: any) => ({
    date: p.created_at,
    community: p.communities?.title || "Comunidad Eliminada",
    amount: p.price,
    fee: p.platform_fee,
    user: p.user_id, // Luego podrías traer el email si tienes una tabla de perfiles
  }));

  return { totalVolume, totalFees, totalToPay, recentPayments };
}
