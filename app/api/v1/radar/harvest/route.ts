import { NextResponse } from "next/server";
import Exa from "exa-js";
import { createClient } from "@supabase/supabase-js";
import { GoogleGenerativeAI } from "@google/generative-ai";

export const dynamic = "force-dynamic";

const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("Authorization");
    const isVercelCron = authHeader === `Bearer ${process.env.CRON_SECRET}`;
    let isHumanAdmin = false;

    if (!isVercelCron) {
      const supabaseAuth = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      
      const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(
        authHeader?.replace("Bearer ", "") || ""
      );

      if (!authError && user && user.id === ADMIN_ID) isHumanAdmin = true;
    }

    if (!isVercelCron && !isHumanAdmin) {
      console.warn("⛔ [RADAR]: Intruso bloqueado.");
      return NextResponse.json({ error: "ACCESO DENEGADO" }, { status: 403 });
    }

    console.log(`✅ [RADAR]: Disparo Autorizado. Modo Guerra Total Masiva.`);

    const exa = new Exa(process.env.EXA_API_KEY);
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    // 💣 1. VECTORES DE ATAQUE MASIVO (Atacando todas las plataformas y dolores)
    const attackVectors = [
      // 🔴 HOTMART (Latam/España)
      "estoy harto de las comisiones de hotmart",
      "alternativa a hotmart para mi curso",
      "hotmart es un robo comisiones",
      "por qué me fui de hotmart",
      "plataforma para vender cursos sin hotmart",
      "me bloquearon el dinero en hotmart",

      // 🔵 SKOOL (Global)
      "why I left skool community",
      "skool alternative no monthly fee",
      "skool is too expensive for my community",
      "skool es muy caro alternativa",
      "migrating my community from skool",

      // 🟣 CIRCLE & MIGHTY NETWORKS
      "circle.so pricing is ridiculous alternative",
      "moving away from mighty networks",
      "better than circle.so for communities",

      // 🟠 DISCORD & SLACK
      "discord sucks for paid communities",
      "migrating my community off discord",
      "discord is too chaotic for my members",
      "discord no sirve para cobrar membresías",

      // 🟢 KAJABI, PATREON, TEACHABLE
      "kajabi alternative cheaper",
      "patreon takes too much cut",
      "leaving patreon for another platform",

      // 💥 FACEBOOK GROUPS Y QUEJAS GENÉRICAS
      "buscando alternativa a facebook groups para mi comunidad",
      "por qué cerré mi grupo de facebook",
      "best platform to replace facebook groups",
      "tired of platform fees taking my course revenue"
    ];

    const randomQuery = attackVectors[Math.floor(Math.random() * attackVectors.length)];
    console.log("📡 RADAR MASIVO: Apuntando a ->", randomQuery);

    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);

    // 2. EXTRACCIÓN MASIVA LIMITADA A REDES (Red de 25 resultados)
    const searchResult = await exa.searchAndContents(randomQuery, {
      type: "neural",
      useAutoprompt: true,
      numResults: 25,
      text: true,
      startPublishedDate: twoMonthsAgo.toISOString(),
      // 🚧 MAGIA ANTI-BLOGS Y FOCO EN VIDEOS/GRUPOS:
      includeDomains: [
        "youtube.com", 
        "facebook.com", 
        "reddit.com", 
        "x.com", 
        "twitter.com", 
        "linkedin.com", 
        "quora.com", 
        "tiktok.com"
      ]
    });

    const results = searchResult.results;

    // 3. ESCUDO ANTI-DUPLICADOS Y EMBUDO DE SUPERVIVENCIA
    const extractedUrls = results.map(r => r.url);
    const { data: existingLeads } = await supabaseAdmin
      .from("tactical_leads")
      .select("target_handle")
      .in("target_handle", extractedUrls);

    const existingUrlsSet = new Set(existingLeads?.map(l => l.target_handle) || []);
    
    // 🚦 Cortamos la lista a un máximo de 10 leads frescos. Así, 10 leads x 4 seg = 40 seg. Vercel NO corta.
    const freshLeads = results.filter(lead => !existingUrlsSet.has(lead.url)).slice(0, 10);
    console.log(`📊 Red Pescó: ${results.length} | Repetidos: ${results.length - freshLeads.length} | Procesando: ${freshLeads.length} (Max 10)`);

    let nodesInfected = 0;

    // 4. PROCESAMIENTO IA (PROTOCOLO ANTI-BANEO INTACTO DE 4 SEGUNDOS)
    for (const lead of freshLeads) {
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
      const contentToAnalyze = lead.text?.substring(0, 2000) || "No content available";

      // 🧠 PROMPT CABALLO DE TROYA V3 (Camaleónico según plataforma)
      const analysisPrompt = `
        Analiza si el autor es un creador/infoproductor quejándose de plataformas (Hotmart, Skool, Kajabi, Circle, Patreon, Discord, Facebook Groups) o buscando alternativas.
        Contenido: "${contentToAnalyze}"
        URL: "${lead.url}"

      INSTRUCCIONES TÁCTICAS (CRÍTICO):
        1. FILTRO ANTI-BASURA: Si el texto es una noticia periodística, un blog corporativo o un artículo SEO, pon "isAlpha": false INMEDIATAMENTE.
        2. ADAPTACIÓN AL MEDIO (CLAVE PARA INFILTRACIÓN):
           - Si la URL es YOUTUBE / TIKTOK: Asume que le mandarás un DM por Instagram o un Email. Empieza con "¡Hola! Acabo de ver tu video en YouTube sobre cómo te roban con las comisiones..."
           - Si la URL es FACEBOOK / LINKEDIN: Asume que es para enviarle un DM por Messenger. Empieza con: "Hola, vi tu post en el grupo sobre..."
           - Si la URL es REDDIT / QUORA: DM privado, de colega a colega, quejándose del mismo problema.
        3. PROTOCOLO SUPERVIVENCIA: NUNCA vendas directamente tu plataforma en el primer mensaje. NUNCA uses links (urls). Termina siempre con una pregunta casual para iniciar charla.
        4. IDIOMA: Responde EXACTAMENTE en el idioma en que está el video/post original del usuario.

        Responde ESTRICTAMENTE en JSON:
        {
          "isAlpha": boolean,
          "score": float,
          "reason": "Menciona a qué plataforma está criticando (Skool, Hotmart, Discord, etc.) y por qué la odia",
          "draft": "El DM estratégico adaptado perfectamente al tipo de red social",
          "geo": {
            "city": "string",
            "country": "string",
            "lat": number,
            "lng": number
          }
        }
      `;

      try {
        // 🛡️ MATRIZ DE SIGILO DE 4 SEGUNDOS (INTACTA PARA TU SEGURIDAD Y CUOTA DE GOOGLE)
        await new Promise((resolve) => setTimeout(resolve, 4000));
        console.log(`🧠 Infiltrando objetivo fresco: ${lead.url}`);

        const response = await model.generateContent(analysisPrompt);
        const cleanedJson = response.response.text().replace(/```json|```/g, "").trim();
        const analysis = JSON.parse(cleanedJson);

        if (analysis.isAlpha && analysis.score > 0.5) {
          const { error: insertError } = await supabaseAdmin
            .from("tactical_leads")
            .insert({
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
              location_city: analysis.geo.city,
              location_country: analysis.geo.country,
              latitude: analysis.geo.lat,
              longitude: analysis.geo.lng,
            });

          if (!insertError) nodesInfected++;
        }
      } catch (e: any) {
        if (e.message?.includes("429")) {
          console.error("⚠️ Cuota de Google excedida. Pausa táctica de 10s...");
          await new Promise((resolve) => setTimeout(resolve, 10000));
        }
        continue;
      }
    }

    return NextResponse.json({
      success: true,
      scanned_total: results.length,
      fresh_leads_analyzed: freshLeads.length,
      targets_captured: nodesInfected,
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Radar Interrumpido", details: err.message }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return POST(req);
}