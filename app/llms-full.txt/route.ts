import { buildLlmsTxt, llmsResponse } from "@/lib/llms";

export const dynamic = "force-dynamic";

/** 🤖 Resumen completo para asistentes de IA, con todas las preguntas frecuentes (es y en). */
export async function GET() {
  return llmsResponse(await buildLlmsTxt({ full: true }));
}
