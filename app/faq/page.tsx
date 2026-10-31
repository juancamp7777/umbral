import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FaqContent from "../components/FaqContent";
import { faqSections } from "../lib/faq";
import { tL } from "../lib/languages";
import { visitLang } from "../lib/visit-lang";
import { getTenant, MASTER_TENANT_ID } from "../lib/tenant";
import { jsonLdScript } from "../lib/structured-data";

/**
 * ❓ /faq: preguntas frecuentes de Umbral con sus datos estructurados (schema.org FAQPage),
 * en el idioma de la visita. Solo existe en Umbral: en una marca blanca no aplica (habla de
 * precios y herramientas de Umbral).
 */
export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await visitLang();
  return {
    title: tL(lang, "Preguntas frecuentes", "Frequently asked questions"),
    description: tL(
      lang,
      "Cuánto cuesta crear tu comunidad en Umbral, cómo cobras a tus miembros, qué comisión cobra, clases en vivo con traducción, MarketPredator y marca blanca.",
      "What it costs to create your community on Umbral, how you charge your members, the fee it takes, live classes with translation, MarketPredator and white label.",
    ),
  };
}

export default async function FaqPage() {
  const tenant = await getTenant();
  if (tenant.id !== MASTER_TENANT_ID) notFound();
  const { lang } = await visitLang();
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: lang,
    mainEntity: faqSections(lang).flatMap((s) =>
      s.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
    ),
  };
  return (
    <>
      {jsonLdScript(faq)}
      <FaqContent />
    </>
  );
}
