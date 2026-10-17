import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import * as cheerio from "cheerio";
import TurndownService from "turndown";
import { GoogleGenerativeAI } from "@google/generative-ai";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const turndownService = new TurndownService();
// ... (Imports y setup igual)

export async function POST(req: Request) {
  try {
    const { url, creator_id } = await req.json();
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

    // 1. 📡 EXTRACCIÓN (Lógica limpia del código 2)
    const response = await fetch(url, { headers: { 'User-Agent': 'Umbral-Bot/1.0' } });
    const html = await response.text();
    const $ = cheerio.load(html);
    $("script, style, nav, footer, header").remove();
    
    const pageTitle = $("title").text().trim() || "Enlace Vinculado";
    const markdown = turndownService.turndown($("body").html() || "");

    // 2. 🧬 FRAGMENTACIÓN INTELIGENTE (Párrafos = Mejor IA)
    const chunks = markdown
      .split(/\n\n+/)
      .filter(c => c.trim().length > 100) 
      .map(c => c.substring(0, 1500));

    // 3. 🧠 VECTORIZACIÓN CONTROLADA (Serial para evitar el 429 de la Free Tier)
    const embedModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const results = [];

    for (const chunk of chunks) {
      try {
        const result = await embedModel.embedContent(chunk);
        results.push({
          creator_id,
          content: chunk,
          embedding: result.embedding.values,
          metadata: { url, title: pageTitle },
        });
        
        // ⚡ PEAJE DE SEGURIDAD: Pequeña pausa de 200ms para no asfixiar la API Free
        await new Promise(resolve => setTimeout(resolve, 200)); 
      } catch (e: any) {
        if (e.message.includes("429")) {
          console.warn("⚠️ API SATURADA: Saltando fragmento para salvar la ingesta.");
          continue; // Si se satura, seguimos con el siguiente en lugar de morir
        }
      }
    }

    // 4. 💾 CARGA MASIVA (Un solo viaje a Supabase)
    if (results.length > 0) {
      await supabaseAdmin.from("bunker_wisdom_fragments").insert(results);
    }

    // ... (Registro en el índice igual)

    return NextResponse.json({ success: true, fragments: results.length });
  } catch (error: any) {
    return NextResponse.json({ error: "Fallo en la matriz de sabiduría." }, { status: 500 });
  }
}