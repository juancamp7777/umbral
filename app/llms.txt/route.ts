import { buildLlmsTxt, llmsResponse } from "@/lib/llms";

export const dynamic = "force-dynamic";

/** 🤖 Resumen de Umbral para asistentes de IA (https://llmstxt.org). */
export async function GET() {
  return llmsResponse(await buildLlmsTxt({ full: false }));
}
