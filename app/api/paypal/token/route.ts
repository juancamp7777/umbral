import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) { // 🛡️ Cambiado a POST para mayor seguridad
  try {
    // 1. VALIDACIÓN DE IDENTIDAD (Solo personal autorizado)
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader?.replace("Bearer ", "") || ""
    );

    if (authError || !user) {
      return NextResponse.json({ error: "ACCESO AL NÚCLEO DENEGADO" }, { status: 401 });
    }

    // 2. EXTRACCIÓN DE CREDENCIALES (Capa de Servidor)
    const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
    const secret = process.env.PAYPAL_SECRET;

    if (!clientId || !secret) {
      console.error("🔥 ERROR DE AVIÓNICA: Faltan credenciales en el .env");
      return NextResponse.json({ error: "PayPal credentials missing" }, { status: 500 });
    }

    // 3. APRETÓN DE MANOS CRIPTOGRÁFICO (Base64)
    const auth = Buffer.from(`${clientId}:${secret}`).toString("base64");

    const res = await fetch("https://api-m.paypal.com/v1/oauth2/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });

    const data = await res.json();

    // 4. RESPUESTA SELLADA
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store, max-age=0", // 🛡️ Prohibido guardar este token en caché
      },
    });

  } catch (error: any) {
    console.error("💥 FALLO EN EL INTERCAMBIO DE TOKEN:", error.message);
    return NextResponse.json({ error: "Fallo en la sincronía con PayPal" }, { status: 500 });
  }
}
