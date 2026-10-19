import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as cheerio from "cheerio";
import TurndownService from "turndown";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { lookup } from "node:dns/promises";
import net from "node:net";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const turndownService = new TurndownService();
const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BYTES = 2_000_000; // 2 MB de HTML como máximo
const MAX_CHUNKS = 40;

/** IP privada, local o reservada (no se permite que el servidor la visite). */
function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 10 || a === 127 || a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  // IPv4 escrita como IPv6 (::ffff:127.0.0.1 o ::ffff:7f00:1): se revisa como IPv4.
  const dotted = v6.match(/^::ffff:(?:0:)?(\d+\.\d+\.\d+\.\d+)$/);
  if (dotted) return isPrivateIp(dotted[1]);
  const hex = v6.match(/^::ffff:(?:0:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (hex) {
    const a = parseInt(hex[1], 16);
    const b = parseInt(hex[2], 16);
    return isPrivateIp(`${a >> 8}.${a & 255}.${b >> 8}.${b & 255}`);
  }
  return (
    v6.startsWith("::") || // ::, ::1 y direcciones IPv4 "compatibles"
    v6.startsWith("64:ff9b:") || // NAT64
    v6.startsWith("fc") || v6.startsWith("fd") || // red privada
    v6.startsWith("fe8") || v6.startsWith("fe9") || v6.startsWith("fea") || v6.startsWith("feb") || // enlace local
    v6.startsWith("ff") // multicast
  );
}

/** Solo enlaces públicos http(s): nada de servidores internos (SSRF). */
async function safePublicUrl(raw: string): Promise<URL | null> {
  let u: URL;
  try {
    u = new URL(String(raw || "").trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, ""); // [::1] -> ::1
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) return null;
  if (net.isIP(host)) return isPrivateIp(host) ? null : u;
  try {
    const addrs = await lookup(host, { all: true });
    if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) return null;
  } catch {
    return null;
  }
  return u;
}

async function readLimited(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    total += value.length;
    if (total > MAX_BYTES) {
      await reader.cancel();
      break;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks.map((c) => Buffer.from(c))));
}

/**
 * 🧠 Cerebro del Búnker: el creador vincula un enlace y su contenido pasa a la sabiduría que
 * usa la IA de su comunidad. Exige sesión; cada creador solo alimenta su propio cerebro.
 */
export async function POST(req: Request) {
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const { data: authData } = token ? await supabaseAdmin.auth.getUser(token) : { data: { user: null } };
    const caller = authData?.user;
    if (!caller) return NextResponse.json({ error: "NO_AUTORIZADO" }, { status: 401 });

    const { url, creator_id } = await req.json().catch(() => ({}));
    const isAdmin = caller.id === ADMIN_ID;
    const creatorId = isAdmin && typeof creator_id === "string" && UUID_RE.test(creator_id) ? creator_id : caller.id;

    const target = await safePublicUrl(url);
    if (!target) return NextResponse.json({ error: "ENLACE_NO_VALIDO" }, { status: 400 });

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

    // 1. 📡 EXTRACCIÓN con tiempo y tamaño máximos. Las redirecciones se siguen a mano (máx. 3)
    // revisando cada salto, para que nadie use un enlace que rebote a un servidor interno.
    let current: URL | null = target;
    let response: Response | null = null;
    for (let hop = 0; hop < 4 && current; hop++) {
      response = await fetch(current.toString(), {
        headers: { "User-Agent": "Umbral-Bot/1.0" },
        redirect: "manual",
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status >= 300 && response.status < 400 && response.headers.get("location")) {
        current = await safePublicUrl(new URL(response.headers.get("location")!, current).toString());
        if (!current) return NextResponse.json({ error: "ENLACE_NO_VALIDO" }, { status: 400 });
        continue;
      }
      break;
    }
    if (!response || !response.ok) return NextResponse.json({ error: "ENLACE_NO_RESPONDE" }, { status: 400 });
    const html = await readLimited(response);
    const $ = cheerio.load(html);
    $("script, style, nav, footer, header").remove();

    const pageTitle = ($("title").text().trim() || "Enlace Vinculado").slice(0, 200);
    const markdown = turndownService.turndown($("body").html() || "");

    // 2. 🧬 FRAGMENTACIÓN INTELIGENTE (Párrafos = Mejor IA)
    const chunks = markdown
      .split(/\n\n+/)
      .filter((c) => c.trim().length > 100)
      .map((c) => c.substring(0, 1500))
      .slice(0, MAX_CHUNKS);

    // 3. 🗂️ Registro en el índice (lo que ve el creador en "Índice de sabiduría")
    const { data: doc, error: docError } = await supabaseAdmin
      .from("bunker_knowledge")
      .insert({
        creator_id: creatorId,
        file_name: pageTitle,
        file_url: target.toString(),
        content_summary: markdown.replace(/\s+/g, " ").trim().slice(0, 300),
      })
      .select("id")
      .single();
    if (docError) console.error("⚠️ Índice de sabiduría:", docError.message);

    // 4. 🧠 VECTORIZACIÓN CONTROLADA (Serial para evitar el 429 de la Free Tier)
    const embedModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const results = [];

    for (const chunk of chunks) {
      try {
        const result = await embedModel.embedContent(chunk);
        results.push({
          creator_id: creatorId,
          document_id: doc?.id || null,
          content: chunk,
          embedding: result.embedding.values,
          metadata: { url: target.toString(), title: pageTitle },
        });

        // ⚡ PEAJE DE SEGURIDAD: Pequeña pausa de 200ms para no asfixiar la API Free
        await new Promise((resolve) => setTimeout(resolve, 200));
      } catch (e: any) {
        if (String(e?.message || "").includes("429")) {
          console.warn("⚠️ API SATURADA: Saltando fragmento para salvar la ingesta.");
          continue; // Si se satura, seguimos con el siguiente en lugar de morir
        }
      }
    }

    // 5. 💾 CARGA MASIVA (Un solo viaje a Supabase)
    if (results.length > 0) {
      await supabaseAdmin.from("bunker_wisdom_fragments").insert(results);
    }

    return NextResponse.json({ success: true, fragments: results.length, documentId: doc?.id || null });
  } catch (error: any) {
    console.error("❌ Ingesta de enlace:", error?.message);
    return NextResponse.json({ error: "Fallo en la matriz de sabiduría." }, { status: 500 });
  }
}
