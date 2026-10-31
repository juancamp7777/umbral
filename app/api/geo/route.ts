import { NextResponse } from "next/server";
import { langFromCountry } from "@/lib/lang";

export const dynamic = "force-dynamic";

/** País de la conexión y el idioma que le corresponde (Vercel pone el país en una cabecera). */
export async function GET(req: Request) {
  const country = (req.headers.get("x-vercel-ip-country") || "").toUpperCase();
  return NextResponse.json({ country, lang: langFromCountry(country) });
}
