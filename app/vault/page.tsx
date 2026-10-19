"use client";
import { tL } from "@/lib/languages";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useLang } from "@/context/LanguageContext";
import { translations } from "../lib/languages";
import Link from "next/link";
import { openResource } from "@/lib/open-resource";

export default function VaultPage() {
  const { user } = useAuth();
  const { lang, t } = useLang(); // Extraemos lang y t del cerebro global

  const [myAssets, setMyAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadVault() {
      if (!user) return;
      try {
        const { data, error } = await supabase
          .from("purchases_products")
          .select(
            `id, product_id, community_resources:product_id (id, title, file_type)`,
          )
          .eq("user_id", user.id)
          .eq("status", "active");
        if (!error && data) setMyAssets(data);
      } catch (err) {
        console.error("Vault sync error:", err);
      } finally {
        setLoading(false);
      }
    }
    loadVault();
  }, [user]);

  // Si 't' no tiene la llave (por si acaso), usamos un fallback seguro
  const vaultTitle = t?.finalVaultTitle || "Bóveda de Activos";
  const vaultSub = t?.finalVaultSub || "Protocolos y materiales";

  if (loading)
    return (
      <div className="min-h-screen bg-transparent flex items-center justify-center text-blue-500 uppercase text-xs tracking-[1em] animate-pulse">
        {t?.finalVaultSync || "SYNCING..."}
      </div>
    );

  return (
    // La 'key={lang}' obliga a la página a refrescarse por completo si cambias el idioma
    <main
      key={lang}
      className="min-h-screen bg-transparent text-white p-8 md:p-20"
    >
      <header className="mb-16 border-l-4 border-blue-600 pl-6">
        <h1 className="text-4xl font-black uppercase italic tracking-tighter">
          {vaultTitle}
        </h1>
        <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-2">
          {vaultSub}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {myAssets.map((asset) => (
          <div
            key={asset.id}
            className="bg-[#0a0a0a] border border-white/5 p-8 rounded-[30px] shadow-2xl group"
          >
            <h3 className="text-xl font-black uppercase italic mb-4">
              {asset.community_resources?.title}
            </h3>
            <button
              type="button"
              onClick={() => asset.community_resources?.id && openResource(asset.community_resources.id, lang)}
              className="inline-block w-full bg-white text-black text-center py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest"
            >
              {t?.finalVaultOpen || "OPEN"}
            </button>
          </div>
        ))}
      </div>

      {myAssets.length === 0 && (
        <div className="text-center py-24 border border-dashed border-white/10 rounded-[60px]">
          <p className="text-gray-600 font-black uppercase tracking-widest text-[10px]">
            {t?.finalVaultEmpty}
          </p>
          <Link
            href="/explore"
            className="text-blue-500 text-[10px] font-black uppercase mt-6 inline-block"
          >
            {t?.finalVaultGo || "EXPLORE"} →
          </Link>
          <Link
            href="/support"
            className="text-[9px] font-black uppercase tracking-[0.2em] text-blue-500/60 hover:text-blue-400 transition-all border-b border-blue-500/20 pb-1"
          >
            {tL(lang, "¿Problemas con la red?", "Network issues?")} —&gt;
          </Link>
        </div>
      )}
    </main>
  );
}
