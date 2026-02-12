import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

export async function POST(req: NextRequest) {
  const { communityId } = await req.json();

  if (!communityId)
    return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await supabase
    .from("community_products")
    .delete()
    .eq("community_id", communityId);

  await supabase.from("communities").delete().eq("id", communityId);

  return NextResponse.json({ success: true });
}
