import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// ID DE AUTORIDAD CENTRAL (MODO DIOS)
const ADMIN_ID = "889760b5-1c0c-49b2-954d-6e6be364bd0d";

// INICIALIZACIÓN DE INFRAESTRUCTURA SUPABASE
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // Llave maestra de servidor
);

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey)
      return NextResponse.json({ error: "NÚCLEO IA OFFLINE" }, { status: 500 });

    const body = await req.json().catch(() => ({}));
    const {
      prompt = "",
      history = [],
      lang = "es",
      creator_id = null,
      mode = "",
    } = body;

    // --- 🕵️ PROTOCOLO DE IDENTIDAD Y SERVICIOS ---
    const isGodMode = creator_id === ADMIN_ID;
    const isBabel =
      mode === "BABEL" || prompt.includes("Translate this for dubbing");
    const isOracle = mode === "ORACLE" || prompt.includes("HIVE_MIND");
    const isArbitrage =
      mode === "ARBITRAGE" || prompt.includes("Analiza mis suministros");

    // REGLA DE NEGOCIO: Babel (Traducción/Voz) es el único servicio gratuito
    const isFreeService = isBabel;

    const genAI = new GoogleGenerativeAI(apiKey);
    let wisdomContext = "";

    // --- 💳 FASE 1: AUDITORÍA DE ENERGÍA (PAYWALL) ---
    let currentCredits = 0;
    if (!isGodMode && !isFreeService && creator_id) {
      const { data: profile, error } = await supabaseAdmin
        .from("profiles")
        .select("credits")
        .eq("id", creator_id)
        .single();

      if (error || !profile || profile.credits <= 0) {
        return NextResponse.json(
          {
            text: "🚨 [ENERGÍA INSUFICIENTE]: El acceso al Oráculo requiere combustible. Recarga en el Búnker de PayPal.",
            needsRecharge: true,
            isQuotaExceeded: false,
          },
          { status: 200 },
        );
      }
      currentCredits = profile.credits;
    }

    // --- 🧬 FASE 2: RECUPERACIÓN DE SABIDURÍA (RAG) ---
    if (creator_id && prompt.trim() !== "") {
      try {
        const embedModel = genAI.getGenerativeModel({
          model: "text-embedding-004",
        });
        const res = await embedModel.embedContent(prompt);

        // Consultamos la Colmena de Supabase
        const { data: fragments } = await supabaseAdmin.rpc(
          "match_bunker_wisdom",
          {
            query_embedding: res.embedding.values,
            match_threshold: 0.5,
            match_count: 3,
            p_creator_id: creator_id,
          },
        );

        if (fragments?.length) {
          wisdomContext = `\n[SABIDURÍA PRIVADA DEL BÚNKER]: ${fragments.map((f: any) => f.content).join(" ")}\n`;
        }
      } catch (e) {
        console.error("RAG_BYPASS: Operando con datos de red estándar.");
      }
    }

    // --- 📡 FASE 3: ENRUTAMIENTO DE INTELIGENCIA ---
    let systemPrompt =
      "Eres el Oráculo de Umbral OS. Tono: Ciberpunk, estratégico, lacónico.";
    if (isGodMode)
      systemPrompt +=
        " REGLA: El usuario es el ARQUITECTO SUPREMO. Acceso total concedido.";

    if (isBabel) {
      systemPrompt = `[MODO BABEL DUBBING]: Servicio Gratuito. Traduce a: ${lang}. REGLA: Devuelve EXCLUSIVAMENTE JSON: {"text": "...", "pitch": 1.0, "rate": 1.0}. No des explicaciones.`;
    } else if (isArbitrage) {
      systemPrompt = `[MODO ARBITRAJE TÁCTICO]: Valor High-Ticket B2B. Mínimo $50k USD. Formato: Market Gap | Value Projection | DIRECTIVA.`;
    } else if (isOracle) {
      systemPrompt = `[MODO HIVE-MIND ORACLE]: Analiza ecos de red. Máximo 2 oraciones. Estructura: PATRÓN: [Analisis]. DIRECTIVA: [Acción].`;
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: `${systemPrompt}\n${wisdomContext}\nRESPONDE ESTRICTAMENTE EN ${lang.toUpperCase()}.`,
      generationConfig: isBabel ? { responseMimeType: "application/json" } : {},
    });

    // Optimización de tokens (Memoria de corto plazo)
    const chat = model.startChat({
      history: history
        .map((h: any) => ({
          role: h.role === "model" ? "model" : "user",
          parts: [{ text: String(h.parts?.[0]?.text || h.text || "") }],
        }))
        .slice(-4),
    });

    const finalMsg =
      prompt.trim() || (isArbitrage ? "Ejecuta auditoría." : "Inicia escaneo.");
    const result = await chat.sendMessage(finalMsg);
    const aiResponse = result.response.text();

    // 🚀 AQUÍ EMPIEZA EL REEMPLAZO (FASE 4 + RESPUESTA FINAL BLINDADA)
    let finalOutput;
    if (isBabel) {
      try {
        // 🛡️ Limpieza de "ruido" de la IA (Markdown backticks)
        const cleanJSON = aiResponse.replace(/```json|```/g, "").trim();
        finalOutput = JSON.parse(cleanJSON);
      } catch (e) {
        console.error("FALLO_PARSING_BABEL: Reintentando formato plano.");
        finalOutput = { text: aiResponse, error: "FORMAT_ADJUSTED" };
      }
    } else {
      finalOutput = { text: aiResponse };
    }

    // --- 📉 FASE 4: LIQUIDACIÓN DE ACTIVOS (Deducción) ---
    if (!isGodMode && !isFreeService && creator_id) {
      // El cobro ocurre solo si la IA respondió con éxito
      await supabaseAdmin.rpc("decrement_credits", { user_id: creator_id });
      console.log(`[UMBRAL_ENERGY]: 1 unidad debitada del nodo ${creator_id}`);
    }

    // --- 🚀 RESPUESTA FINAL SELLADA ---
    return NextResponse.json(finalOutput);
  } catch (error: any) {
    // 🛡️ MANEJO DE RESILIENCIA (Error 429 / Quota)
    if (error.message?.includes("429") || error.message?.includes("quota")) {
      return NextResponse.json(
        {
          text: "🚨 [SISTEMA EN ENFRIAMIENTO]: Cuota de 20 disparos agotada. Reiniciando reactor en 24h.",
          isQuotaExceeded: true,
        },
        { status: 200 },
      );
    }

    console.error("🔥 FALLO EN LA MATRIZ:", error.message);
    return NextResponse.json(
      { error: "Fallo en la matriz neuronal." },
      { status: 500 },
    );
  }
}
