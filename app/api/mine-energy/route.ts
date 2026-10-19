import { NextResponse } from "next/server";

/**
 * ⛔ Minería de energía por minutos que mandaba el navegador: cerrada.
 * Cualquiera podía pedir 480 minutos una y otra vez y crearse energía sin límite.
 * El Modo Enfoque ahora lo mide el servidor (start_focus / finish_focus, máximo 120 al día).
 */
export async function POST() {
  return NextResponse.json(
    { error: "RUTA_CERRADA", detail: "El Modo Enfoque se registra desde la comunidad (Arsenal)." },
    { status: 410 },
  );
}
