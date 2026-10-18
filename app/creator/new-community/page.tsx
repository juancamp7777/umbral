"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import Script from "next/script";
import { translations } from "../../lib/languages"; // IMPORTACIÓN CLAVE

export default function NewCommunityPage() {
  const { user, isAdmin } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const paypalRef = useRef(false);
  const [isPremium, setIsPremium] = useState(false);
  // LÓGICA DE IDIOMA
  const [lang, setLang] = useState<"es" | "en">("es");
  const t = translations[lang];

  useEffect(() => {
    const savedLang = localStorage.getItem("umbral_lang") as "es" | "en";
    if (savedLang) setLang(savedLang);
  }, []);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(0);
  const [communityCount, setCommunityCount] = useState(0);

  useEffect(() => {
    const checkLimit = async () => {
      if (!user) return;
      const { count } = await supabase
        .from("communities")
        .select("*", { count: "exact", head: true })
        .eq("owner_id", user.id);
      setCommunityCount(count || 0);
    };
    checkLimit();
  }, [user]);

  const needsExtraPayment = !isAdmin && communityCount >= 5;

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9 -]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  };

  const createCommunityRecord = async (orderId?: string) => {
    setLoading(true);
    try {
      // 1. REGISTRO INICIAL EN LA BÓVEDA (SUPABASE)
      // Usamos .select().single() para obtener el ID de la comunidad recién creada
      const { data: newCommunity, error: createError } = await supabase
        .from("communities")
        .insert({
          title: name,
          slug: slug,
          description: description,
          is_premium: isPremium,
          price: isPremium ? Number(price) : 0,
          owner_id: user?.id,
          status: "active",
        })
        .select()
        .single();

      if (createError) throw createError;

      // 2. DISPARADOR DE SINCRONÍA PAYPAL (Solo si es Premium)
      if (isPremium && newCommunity) {
        console.log(">>> [SISTEMA]: Generando Activo Digital en PayPal...");

        try {
          const syncPayPal = await fetch("/api/paypal/sync-community", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              communityId: newCommunity.id,
              price: Number(price),
              title: name,
            }),
          });

          if (!syncPayPal.ok) {
            console.error(
              "❌ [FALLO]: El registro se creó pero PayPal no respondió.",
            );
            alert(
              "⚠️ NODO CREADO, pero la pasarela falló. Recalibra el valor en el dashboard.",
            );
          } else {
            console.log("✅ [ÉXITO]: Plan de PayPal vinculado correctamente.");
          }
        } catch (syncErr) {
          console.error("❌ [CRÍTICO]: Error de red en sincronía PayPal.");
        }
      }

      // 3. REDIRECCIÓN AL NÚCLEO
      router.push(`/${slug}`);
    } catch (err: any) {
      console.error("Error de autoridad:", err);
      alert("DETALLE TÉCNICO: " + (err.details || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-transparent text-white pt-32 pb-20 px-6 overflow-hidden relative">
      {/* Efecto de fondo estilo Landing */}
      <div className="absolute top-[-10%] left-1/2 -z-0 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[120px]" />

      <div className="max-w-3xl mx-auto relative z-10">
        <header className="mb-16 text-center">
          <h1 className="text-5xl md:text-7xl font-black uppercase italic tracking-tighter mb-4 leading-none">
            {isAdmin ? t.foundNodeGod : t.foundNewThreshold}
          </h1>
          <p className="text-gray-500 text-[10px] font-black uppercase tracking-[0.5em] opacity-60">
            {isAdmin
              ? t.architechtAccess
              : `${t.networkStatus}: ${communityCount}/5 ${t.nodesUsed}.`}
          </p>
        </header>

        {needsExtraPayment && (
          <div className="bg-blue-600/5 border border-blue-500/20 p-10 rounded-[40px] mb-12 text-center animate-in fade-in zoom-in duration-700">
            <h3 className="text-blue-500 font-black uppercase tracking-[0.4em] text-xs italic">
              ⚡ {t.expansionRequired}
            </h3>
            <p className="text-[10px] text-gray-500 mt-4 uppercase font-black tracking-widest leading-relaxed">
              {t.limitExceeded}{" "}
              <span className="text-white text-lg ml-2">$10.00 USD</span>
            </p>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!needsExtraPayment) createCommunityRecord();
          }}
          className="space-y-10 bg-[#0a0a0a] p-8 md:p-16 rounded-[50px] border border-white/5 shadow-2xl relative overflow-hidden"
        >
          {/* Brillo interno del formulario */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/5 blur-3xl -z-10" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 ml-2">
                {t.formName}
              </label>
              <input
                required
                placeholder="..."
                className="w-full bg-black border border-white/10 p-5 rounded-2xl text-sm outline-none focus:border-blue-600 transition-all font-bold italic text-white placeholder:text-gray-800"
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(generateSlug(e.target.value));
                }}
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.3em] text-emerald-500 ml-2 opacity-60">
                Slug (URL)
              </label>
              <div className="relative">
                <input
                  readOnly
                  className="w-full bg-black/50 border border-white/5 p-5 rounded-2xl text-[10px] text-emerald-500/50 outline-none font-mono uppercase tracking-widest"
                  value={slug}
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500 ml-2">
              {t.formPurpose}
            </label>
            <textarea
              required
              rows={3}
              className="w-full bg-black border border-white/10 p-5 rounded-2xl text-sm outline-none focus:border-blue-600 transition-all font-medium italic"
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          {/* --- SWITCH MODO PREMIUM / GRATIS --- */}
          <div className="flex items-center justify-between p-6 bg-white/[0.02] border border-white/10 rounded-3xl mt-8 mb-4 group hover:border-blue-500/30 transition-all">
            <div className="text-left">
              <h4 className="text-xs font-black uppercase italic text-white">
                {isPremium ? "ACCESO PREMIUM ACTIVO" : "ACCESO GRATUITO"}
              </h4>
              <p className="text-[8px] text-gray-500 uppercase font-bold tracking-widest">
                {isPremium
                  ? "Se requiere pago para entrar al nodo"
                  : "Cualquier usuario puede entrar libremente"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsPremium(!isPremium)}
              className={`w-14 h-8 rounded-full transition-all relative ${isPremium ? "bg-blue-600 shadow-[0_0_15px_rgba(147,51,234,0.4)]" : "bg-gray-800"}`}
            >
              <div
                className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${isPremium ? "left-7" : "left-1"}`}
              />
            </button>
          </div>
          <div className="w-full md:w-1/2 space-y-3">
            <label className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-500 ml-2">
              {t.formPrice}
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-5 text-blue-500 font-black">
                $
              </span>
              <input
                type="number"
                placeholder="0.00"
                className="w-full bg-black border border-white/10 p-5 pl-10 rounded-2xl text-3xl font-black outline-none focus:border-blue-600 transition-all"
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </div>
          </div>

          {!needsExtraPayment ? (
            <button
              type="submit"
              disabled={loading}
              className="group w-full bg-white text-black py-7 rounded-[24px] font-black uppercase text-[10px] tracking-[0.5em] hover:bg-blue-600 hover:text-white transition-all shadow-xl active:scale-95"
            >
              {loading
                ? "VERIFICANDO..."
                : isPremium
                  ? "FUNDAR NODO PREMIUM"
                  : t.btnCreateFree}
            </button>
          ) : (
            <div className="pt-4">
              <Script
                src={`https://www.paypal.com/sdk/js?client-id=${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}&currency=USD`}
                onLoad={() => {
                  /* initPaypal similar a tu anterior código */
                }}
              />
              <div id="paypal-expansion-button" className="min-h-[150px]" />
              <p className="text-[9px] text-center text-gray-600 uppercase mt-6 tracking-[0.3em] font-black italic">
                {t.paymentNote}
              </p>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
