import { siteOrigin } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Zonas que no aportan a buscadores: privadas (requieren sesión) o técnicas. */
const PRIVATE = [
  "/api/",
  "/admin",
  "/login",
  "/membership/",
  "/dashboard",
  "/purchases",
  "/crm",
  "/inbox",
  "/my-projects",
  "/member/",
  "/creator/dashboard",
  "/creator/products",
  "/verify-mfa",
  "/payment-success",
  "/payment-cancel",
  "/boveda-personal",
  "/bunker-control",
];

/** Cebos del honeypot: se anuncian a propósito para que los bots que no respetan reglas caigan. */
const HONEYPOT = [
  "/api/v1/vault/admin-config",
  "/api/v1/vault/download-backups",
  "/api/v1/vault/legal-assets",
  "/api/v1/vault/report-intruder",
  "/api/v1/dev-suggestions",
  "/api/v1/security/login-alert",
  "/admin-bunker",
  "/system-logs",
];

/**
 * Asistentes de IA y sus buscadores: bienvenidos a todo lo público (así pueden leer y recomendar
 * Umbral), con las mismas zonas cerradas. Google-Extended y Applebot-Extended no son robots sino
 * permisos para usar el contenido en Gemini y Apple Intelligence.
 */
const AI_AGENTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "DuckAssistBot",
  "MistralAI-User",
  "Amazonbot",
  "meta-externalagent",
  "CCBot",
];

function rules(): string[] {
  return ["Allow: /", ...HONEYPOT.map((p) => `Disallow: ${p}`), ...PRIVATE.map((p) => `Disallow: ${p}`)];
}

export async function GET() {
  const origin = await siteOrigin();
  const body = [
    "# [ UMBRAL OS - PROTOCOLO DE PRIVACIDAD ]",
    "# STATUS: ENFORCING SOVEREIGNTY",
    `# Resumen para asistentes de IA: ${origin}/llms.txt`,
    "",
    "User-agent: *",
    ...rules(),
    "",
    "# Asistentes de IA: bienvenidos a las páginas públicas",
    ...AI_AGENTS.map((a) => `User-agent: ${a}`),
    ...rules(),
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
