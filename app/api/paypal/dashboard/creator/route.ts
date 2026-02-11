import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(req: NextRequest) {
  const { creatorId } = await req.json();

  if (!creatorId) {
    return NextResponse.json({ error: "Missing creatorId" }, { status: 400 });
  }

  // 👉 Comunidades del creador
  const { data: communities } = await supabase
    .from("communities")
    .select("id")
    .eq("creator_id", creatorId);

  const communityIds = communities?.map((c) => c.id) || [];

  if (communityIds.length === 0) {
    return NextResponse.json({
      totalRevenue: 0,
      membershipRevenue: 0,
      productRevenue: 0,
      activeMembers: 0,
      totalSales: 0,
    });
  }

  // 👉 Ingresos membresías
  const { data: memberships } = await supabase
    .from("purchases")
    .select("price")
    .in("community_id", communityIds)
    .eq("status", "active");

  const membershipRevenue =
    memberships?.reduce((sum, m) => sum + Number(m.price || 0), 0) || 0;

  // 👉 Ingresos productos
  const { data: products } = await supabase
    .from("purchases_products")
    .select("price")
    .in("community_id", communityIds)
    .eq("status", "active");

  const productRevenue =
    products?.reduce((sum, p) => sum + Number(p.price || 0), 0) || 0;

  // 👉 Miembros activos
  const activeMembers = memberships?.length || 0;

  // 👉 Total ventas
  const totalSales = products?.length || 0;

  return NextResponse.json({
    totalRevenue: membershipRevenue + productRevenue,
    membershipRevenue,
    productRevenue,
    activeMembers,
    totalSales,
  });
}
