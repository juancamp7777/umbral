import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // Usamos service role para saltar bloqueos
);

export async function POST(req: NextRequest) {
  const { commentId } = await req.json();

  if (!commentId) {
    return NextResponse.json(
      { error: "Falta el ID del comentario" },
      { status: 400 },
    );
  }

  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", commentId);

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
