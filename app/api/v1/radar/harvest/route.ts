import { NextResponse } from "next/server";
import Exa from "exa-js";
import { createClient } from "@supabase/supabase-js";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const dynamic = "force-dynamic";

const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";

// Vectores por defecto (fallback del Arquitecto / Umbral): captar creadores hartos de competidores
const DEFAULT_VECTORS = [
  "estoy harto de las comisiones de hotmart",
  "alternativa a hotmart para mi curso",
  "why I left skool community",
  "skool alternative no monthly fee",
  "circle.so pricing is ridiculous alternative",
  "discord sucks for paid communities",
  "kajabi alternative cheaper",
  "patreon takes too much cut",
  "best platform to replace facebook groups",
  "tired of platform fees taking my course revenue",
];
const DEFAULT_PLATFORMS = [
  "youtube.com", "facebook.com", "reddit.com", "x.com",
  "twitter.com", "linkedin.com", "quora.com", "tiktok.com",
];

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("Authorization");
    const isVercelCron = authHeader === `Bearer ${process.env.CRON_SECRET}`;

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    // 🎯 Resolver el DUEÑO de esta corrida
    let ownerId: string;
    if (isVercelCron) {
      ownerId = ADMIN_ID; // corrida programada → radar del Arquitecto (compatibilidad)
    } else {
      const supabaseAuth = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      );
      const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(
        authHeader?.replace("Bearer ", "") || "",
      );
      if (authError || !user) {
        return NextResponse.json({ error: "Firma no válida. Inicia sesión." }, { status: 401 });
      }
      // ✅ Gate premium: solo usuarios con la herramienta de lujo desbloqueada
      const { data: prof } = await supabaseAdmin
        .from("profiles").select("has_predator, role, predator_expires_at").eq("id", user.id).maybeSingle();
      const predActive =
        prof?.has_predator === true &&
        (!prof?.predator_expires_at || new Date(prof.predator_expires_at) > new Date());
      const allowed = prof?.role === "admin" || predActive;
      if (!allowed) {
        return NextResponse.json({ error: "PREDATOR_LOCKED", needsUpgrade: true }, { status: 403 });
      }
      ownerId = user.id;
    }

    // ⚙️ Cargar config del dueño
    const { data: cfg } = await supabaseAdmin
      .from("radar_config").select("*").eq("owner_id", ownerId).maybeSingle();

    const keywords: string[] =
      cfg?.keywords && cfg.keywords.length > 0
        ? cfg.keywords
        : ownerId === ADMIN_ID
          ? DEFAULT_VECTORS
          : [];

    if (keywords.length === 0) {
      return NextResponse.json(
        { error: "RADAR_SIN_CONFIG", message: "Configura al menos una palabra clave en tu radar." },
        { status: 400 },
      );
    }

    const platforms: string[] =
      cfg?.platforms && cfg.platforms.length > 0 ? cfg.platforms : DEFAULT_PLATFORMS;
    const language: string = cfg?.language || "es";
    const tone: string = cfg?.tone || "";
    const perRun: number = Math.min(Math.max(cfg?.per_run_limit || 10, 1), 15);

    const exa = new Exa(process.env.EXA_API_KEY);
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

    const randomQuery = keywords[Math.floor(Math.random() * keywords.length)];

    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);

    // Búsqueda neural limitada a redes
    const searchResult = await exa.searchAndContents(randomQuery, {
      type: "neural",
      useAutoprompt: true,
      numResults: 25,
      text: true,
      startPublishedDate: twoMonthsAgo.toISOString(),
      includeDomains: platforms,
    });
    const results = searchResult.results;

    // 🚫 Anti-duplicados POR DUEÑO
    const extractedUrls = results.map((r) => r.url);
    const { data: existingLeads } = await supabaseAdmin
      .from("tactical_leads")
      .select("target_handle")
      .eq("owner_id", ownerId)
      .in("target_handle", extractedUrls);
    const existingUrlsSet = new Set(existingLeads?.map((l) => l.target_handle) || []);
    const freshLeads = results.filter((lead) => !existingUrlsSet.has(lead.url)).slice(0, perRun);

    let captured = 0;

    for (const lead of freshLeads) {
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      const contentToAnalyze = lead.text?.substring(0, 2000) || "No content available";

      const analysisPrompt = `
Eres un analista de prospección. Buscamos prospectos relacionados con estas señales/intereses: "${keywords.join(" | ")}".
Analiza el siguiente contenido y decide si el AUTOR es un prospecto genuino (una persona expresando esa necesidad, dolor o interés), NO una noticia, blog corporativo ni artículo SEO.

Contenido: "${contentToAnalyze}"
URL: "${lead.url}"

INSTRUCCIONES:
1. Si es noticia/blog/SEO corporativo → "isAlpha": false.
2. Redacta un primer mensaje de contacto corto, humano y NO invasivo, adaptado a la plataforma de la URL (YouTube/TikTok → DM o email; Facebook/LinkedIn → DM; Reddit/Quora → mensaje de colega). NUNCA vendas directo ni pegues links; termina con una pregunta casual para iniciar conversación.
3. Idioma del mensaje: ${language === "en" ? "inglés" : language === "es" ? "español" : language}. Si el post original está en otro idioma, usa el idioma del post.
${tone ? `4. Tono/estilo del mensaje (instrucciones del usuario): "${tone}".` : ""}

Responde ESTRICTAMENTE en JSON:
{
  "isAlpha": boolean,
  "score": float,
  "reason": "por qué es (o no) un buen prospecto, mencionando qué dijo",
  "draft": "el mensaje de contacto adaptado a la red",
  "geo": { "city": "string", "country": "string", "lat": number, "lng": number }
}`;

      try {
        await new Promise((r) => setTimeout(r, 4000)); // anti-baneo / cuota Google
        const response = await model.generateContent(analysisPrompt);
        const cleanedJson = response.response.text().replace(/```json|```/g, "").trim();
        const analysis = JSON.parse(cleanedJson);

        if (analysis.isAlpha && analysis.score > 0.5) {
          const { error: insertError } = await supabaseAdmin
            .from("tactical_leads")
            .insert({
              owner_id: ownerId,
              source_platform: lead.url.includes("youtube.com") ? "YouTube"
                : lead.url.includes("facebook.com") ? "Facebook"
                : lead.url.includes("reddit.com") ? "Reddit"
                : lead.url.includes("quora.com") ? "Quora"
                : lead.url.includes("twitter.com") || lead.url.includes("x.com") ? "Twitter"
                : lead.url.includes("tiktok.com") ? "TikTok"
                : lead.url.includes("linkedin.com") ? "LinkedIn"
                : "Comunidad",
              target_handle: lead.url,
              authority_score: analysis.score,
              detected_friction: analysis.reason,
              bunker_brain_draft: analysis.draft,
              outreach_status: "PENDING",
              location_city: analysis.geo?.city,
              location_country: analysis.geo?.country,
              latitude: analysis.geo?.lat,
              longitude: analysis.geo?.lng,
            });
          if (!insertError) captured++;
        }
      } catch (e: any) {
        if (e.message?.includes("429")) {
          await new Promise((r) => setTimeout(r, 10000));
        }
        continue;
      }
    }

    return NextResponse.json({
      success: true,
      scanned_total: results.length,
      fresh_leads_analyzed: freshLeads.length,
      targets_captured: captured,
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Radar Interrumpido", details: err.message }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return POST(req);
}
