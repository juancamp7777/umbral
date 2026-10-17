import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// ID DE AUTORIDAD CENTRAL (TU MODO DIOS)
const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const { creatorId } = await req.json();

    // 🛡️ 1. ESCÁNER DE IDENTIDAD (Soberanía Financiera)
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") || ""
    );

    // Bloqueo si no hay sesión o si intentan ver el dashboard de OTRO sin ser ADMIN
    if (authError || !user) {
      return NextResponse.json({ error: "IDENTIDAD NO DETECTADA" }, { status: 401 });
    }

    if (user.id !== creatorId && user.id !== ADMIN_ID) {
      return NextResponse.json({ error: "VIOLACIÓN DE SOBERANÍA: Acceso denegado a libros contables" }, { status: 403 });
    }

    // 🔍 2. RECOLECCIÓN DE NODOS (Comunidades)
    const { data: communities } = await supabaseAdmin
      .from("communities")
      .select("id")
      .eq("owner_id", creatorId);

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

    // 💰 3. EXTRACCIÓN DE CAPITAL (Suscripciones y Productos)
    // Usamos Promise.all para disparar ambos escaneos en paralelo y ganar milisegundos
    const [membershipsRes, productsRes] = await Promise.all([
      supabaseAdmin.from("purchases").select("price").in("community_id", communityIds).eq("status", "active"),
      supabaseAdmin.from("purchases_products").select("price").in("community_id", communityIds).eq("status", "active")
    ]);

    const membershipRevenue = membershipsRes.data?.reduce((sum, m) => sum + Number(m.price || 0), 0) || 0;
    const productRevenue = productsRes.data?.reduce((sum, p) => sum + Number(p.price || 0), 0) || 0;

    return NextResponse.json({
      totalRevenue: Number((membershipRevenue + productRevenue).toFixed(2)),
      membershipRevenue: Number(membershipRevenue.toFixed(2)),
      productRevenue: Number(productRevenue.toFixed(2)),
      activeMembers: membershipsRes.data?.length || 0,
      totalSales: productsRes.data?.length || 0,
      status: "SYNC_COMPLETE"
    });

  } catch (error: any) {
    console.error("🔥 FALLO EN EL SISTEMA CONTABLE:", error.message);
    return NextResponse.json({ error: "Fallo en la integridad de la bóveda" }, { status: 500 });
  }
}
