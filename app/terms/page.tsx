"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { translations } from "../lib/languages";

export default function TermsPage() {
  const [lang, setLang] = useState<"es" | "en">("es");
  const t = translations[lang];

  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);
  }, []);

  return (
    <div className="bg-transparent text-gray-300 min-h-screen py-20 px-6 font-sans">
      <div className="max-w-4xl mx-auto border border-white/10 bg-[#0a0a0a] p-8 md:p-12 rounded-2xl shadow-2xl relative overflow-hidden">
        {/* EFECTO ATMOSFÉRICO DE LUJO */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-blue-600/10 blur-[100px] pointer-events-none"></div>

        <header className="mb-12 border-b border-white/5 pb-8 text-center md:text-left relative z-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 mb-6 text-blue-500 hover:text-white transition-colors group"
          >
            <span className="text-xs transition-transform group-hover:-translate-x-1">
              ←
            </span>
            <span className="text-[10px] font-black uppercase tracking-[0.3em]">
              {t.explore}
            </span>
          </Link>
          <h1 className="text-4xl font-black text-white italic uppercase tracking-tighter mb-2">
            {t.legalTitleTerms}
          </h1>
          <p className="text-[10px] text-gray-500 uppercase tracking-[0.4em] font-bold">
            {t.legalUpdate}
          </p>
        </header>

        <div className="space-y-12 text-sm leading-relaxed relative z-10">
          {/* SECCIÓN 1: IDENTIDAD LEGAL (REQUISITO PADDLE) */}
          <section className="relative group">
            <h2 className="text-white font-black text-xs uppercase tracking-[0.4em] mb-4 italic flex items-center gap-2">
              <span className="text-blue-500 text-lg">◈</span> 01.{" "}
              {t.legalSection1}
            </h2>
            <div className="pl-4 border-l border-white/5 space-y-4 text-gray-400 italic">
              <p>
                {lang === "es"
                  ? "Esta infraestructura SaaS y sus protocolos de gestión son operados legalmente por"
                  : "This SaaS infrastructure and its management protocols are legally operated by"}
                <span className="text-white font-black mx-1 tracking-tighter uppercase underline decoration-blue-500/50 decoration-2 underline-offset-4">
                  JUAN SEBASTIAN CAMPOS MALAVER
                </span>
                .
              </p>
              <p>
                {lang === "es"
                  ? "Usted reconoce que el pago por expansión constituye la compra de capacidad digital y no la propiedad del software."
                  : "You acknowledge that payment for expansion constitutes the purchase of digital capacity and not ownership of the software."}
              </p>
            </div>
          </section>

          {/* SECCIÓN 2: POLÍTICA DE REEMBOLSO (BLINDAJE PADDLE) */}
          <section className="p-8 bg-blue-900/5 border border-blue-500/20 rounded-[30px] shadow-[0_0_30px_rgba(168,85,247,0.05)]">
            <h2 className="text-blue-400 font-black text-xs uppercase tracking-[0.4em] mb-4 italic flex items-center gap-2">
              02. {t.legalSection2}
            </h2>
            <p className="text-gray-300 leading-relaxed italic">
              {lang === "es"
                ? "Debido a la naturaleza de entrega inmediata de los recursos digitales dentro del Umbral, no se ejecutan reembolsos automáticos. No obstante, si el nodo experimenta fallos de sincronía técnica comprobables o errores en el procesamiento del cargo, dispone de un ciclo de 7 días naturales para solicitar una auditoría de su caso contactando a nuestro soporte técnico."
                : "Due to the immediate delivery nature of digital resources within the Threshold, automatic refunds are not executed. However, if the node experiences verifiable technical synchrony failures or charge processing errors, you have a 7-day cycle to request a case audit by contacting our technical support."}
            </p>
          </section>

          {/* SECCIÓN 3: JURISDICCIÓN */}
          <section>
            <h2 className="text-white font-black text-xs uppercase tracking-[0.4em] mb-4 italic flex items-center gap-2">
              03. {t.legalSection3}
            </h2>
            <p className="pl-4 border-l border-white/5 text-gray-400 italic">
              {lang === "es"
                ? "Cualquier disputa relacionada con el uso de esta infraestructura se regirá bajo las leyes de la República de Colombia, bajo la jurisdicción de la residencia del operador principal."
                : "Any dispute related to the use of this infrastructure shall be governed by the laws of the Republic of Colombia, under the jurisdiction of the main operator's residence."}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
