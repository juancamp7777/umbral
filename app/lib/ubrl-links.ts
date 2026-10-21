/**
 * UBRL — texto de los mensajes a "tokens" seguros (traído del webchat Beast).
 * Nada llega a innerHTML: el texto se parte en trozos de texto, enlaces y saltos de línea,
 * y cada enlace pasa por isSafeUrl (solo http/https y rutas relativas de un "/").
 */

const URL_RE = /(https?:\/\/[^\s<>"]+|www\.[^\s<>"]+)/gi;
const WEB_PROTOCOLS = ["http:", "https:"];

function defaultOrigin(): string {
  return typeof location !== "undefined" && location.origin && location.origin !== "null"
    ? location.origin
    : "http://localhost";
}

export function isSafeUrl(value: unknown, origin = defaultOrigin(), protocols = WEB_PROTOCOLS): boolean {
  if (!value || typeof value !== "string") return false;
  if (value.startsWith("/")) {
    const second = value[1];
    return second !== "/" && second !== "\\";
  }
  try {
    return protocols.includes(new URL(value, origin).protocol);
  } catch {
    return false;
  }
}

export type Token = { type: "text"; value: string } | { type: "link"; href: string; value: string } | { type: "br" };

function pushText(tokens: Token[], value: string) {
  if (!value) return;
  const last = tokens[tokens.length - 1];
  if (last && last.type === "text") last.value += value;
  else tokens.push({ type: "text", value });
}

function linkify(segment: string, tokens: Token[]) {
  if (!segment) return;
  let cursor = 0;
  URL_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = URL_RE.exec(segment))) {
    pushText(tokens, segment.slice(cursor, match.index));
    // Quita la puntuación final que suele pegarse al enlace ("…umbral.network/pricing.")
    let value = match[0];
    const trail = value.match(/[.,;:!?)\]]+$/);
    if (trail) value = value.slice(0, -trail[0].length);
    const href = value.toLowerCase().startsWith("www.") ? `https://${value}` : value;
    if (isSafeUrl(href)) tokens.push({ type: "link", href, value });
    else pushText(tokens, value);
    cursor = match.index + value.length;
  }
  pushText(tokens, segment.slice(cursor));
}

export function tokenizeText(text: unknown): Token[] {
  const raw = text == null ? "" : String(text);
  const tokens: Token[] = [];
  raw.split("\n").forEach((line, i) => {
    if (i > 0) tokens.push({ type: "br" });
    linkify(line, tokens);
  });
  return tokens;
}
