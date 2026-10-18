"use client";
import { useEffect, useState } from "react";
import { getGlobalFinances } from "@/lib/adminActions";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function AdminVault() {
  const { isAdmin, user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalVolume: 0,
    totalFees: 0,
    totalToPay: 0,
    recentPayments: [] as any[],
  });

  const [flaggedRequests, setFlaggedRequests] = useState<any[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    if (authLoading) return;

    if (user && !isAdmin) {
      router.push("/");
      return;
    }

    if (isAdmin) {
      // Sincronía en paralelo: Finanzas y Seguridad
      Promise.all([getGlobalFinances(), fetchFlaggedRequests()]).then(
        ([financeData]) => {
          setStats(financeData);
          setLoading(false);
        }
      );
    }
  }, [isAdmin, user, router, authLoading]);

  const fetchFlaggedRequests = async () => {
    const { data, error } = await supabase
      .from("mfa_recovery_requests")
      .select(`
        id, user_id, created_at,
        identity_verifications (document_url, selfie_url)
      `)
      .eq("status", "flagged");

    if (!error && data) {
      const formatted = data.map((r: any) => ({
        id: r.id,
        user_id: r.user_id,
        created_at: r.created_at,
        document_url: r.identity_verifications[0]?.document_url,
        selfie_url: r.identity_verifications[0]?.selfie_url,
      }));
      setFlaggedRequests(formatted);
      generateSignedUrlsParallel(formatted); // ⚡ Inyección de velocidad
    }
  };

  const generateSignedUrlsParallel = async (items: any[]) => {
    const urls: Record<string, string> = {};
    
    // 🚀 OPTIMIZACIÓN SILICON VALLEY: Generación en paralelo, no secuencial
    await Promise.all(items.map(async (item) => {
      const [docRes, selfRes] = await Promise.all([
        supabase.storage.from("identity-vault").createSignedUrl(item.document_url, 300),
        supabase.storage.from("identity-vault").createSignedUrl(item.selfie_url, 300)
      ]);

      if (docRes.data) urls[`doc-${item.id}`] = docRes.data.signedUrl;
      if (selfRes.data) urls[`self-${item.id}`] = selfRes.data.signedUrl;
    }));
    
    setSignedUrls(urls);
  };

  const handleVerdict = async (requestId: string, userId: string, approve: boolean) => {
    const status = approve ? "granted" : "rejected";
    const { error } = await supabase
      .from("mfa_recovery_requests")
      .update({ status })
      .eq("id", requestId);

    if (!error) {
      if (approve) {
        // Aquí se dispara el trigger de la Edge Function para el bypass del MFA
        console.log(`[UMBRAL_AUTH]: Acceso concedido al Nodo ${userId}`);
      }
      fetchFlaggedRequests();
    }
  };

  if (authLoading || !isAdmin) return <div className="h-screen bg-[#020202]" />;

  return (
    <main className="min-h-screen bg-transparent text-white p-6 md:p-12 pt-32 font-mono selection:bg-emerald-500/30">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-6">
          <div>
            <h1 className="text-6xl md:text-8xl font-[1000] italic tracking-tighter uppercase leading-none">
              BÓVEDA_CENTRAL
            </h1>
            <div className="flex items-center gap-3 mt-4">
              <div className="h-2 w-2 bg-emerald-500 animate-pulse rounded-full" />
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.5em]">
                Protocolo SOBERANÍA // Admin_Supremo
              </p>
            </div>
          </div>
          
          <div className="bg-emerald-500/5 border border-emerald-500/20 p-6 rounded-3xl backdrop-blur-xl">
             <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mb-1">Status_Financiero</p>
             <p className="text-3xl font-black italic">RED_OPERATIVA</p>
          </div>
        </header>

        {loading ? (
          <div className="flex items-center gap-4 text-[10px] font-black tracking-[1em] text-blue-500 animate-pulse">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            SINCRONIZANDO_SENSORES...
          </div>
        ) : (
          <>
            {/* --- SECCIÓN FINANCIERA (GRID UMBRAL) --- */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
              <div className="bg-[#0a0a0a] border border-white/5 p-10 rounded-[40px] group hover:border-white/20 transition-all">
                <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest mb-4 italic">// Volumen_Total_Red</p>
                <p className="text-5xl font-[1000] italic tracking-tighter">${stats.totalVolume.toLocaleString()}</p>
              </div>
              
              <div className="bg-[#0a0a0a] border border-emerald-500/20 p-10 rounded-[40px] shadow-[0_0_50px_rgba(16,185,129,0.05)] group hover:bg-emerald-500/5 transition-all">
                <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mb-4 italic">// Tributos_Umbral_5%</p>
                <p className="text-5xl font-[1000] italic tracking-tighter text-emerald-400">${stats.totalFees.toLocaleString()}</p>
              </div>

              <div className="bg-[#0a0a0a] border border-blue-500/20 p-10 rounded-[40px] group hover:bg-blue-500/5 transition-all">
                <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest mb-4 italic">// Liquidación_Arquitectos</p>
                <p className="text-5xl font-[1000] italic tracking-tighter text-blue-400">${stats.totalToPay.toLocaleString()}</p>
              </div>
            </div>

            {/* --- WAR ROOM: ALERTAS DE IDENTIDAD --- */}
            {flaggedRequests.length > 0 && (
              <section className="mb-20">
                <div className="flex items-center gap-6 mb-10">
                  <h2 className="text-2xl font-[1000] italic uppercase tracking-tighter text-red-500">
                    Sujetos_En_Revisión_Manual
                  </h2>
                  <div className="h-[1px] flex-1 bg-gradient-to-r from-red-500/50 to-transparent" />
                </div>

                <div className="grid grid-cols-1 gap-6">
                  {flaggedRequests.map((req) => (
                    <div key={req.id} className="bg-[#0f0a0a] border border-red-900/30 p-8 rounded-[45px] flex flex-col md:flex-row gap-10 items-center hover:border-red-500/50 transition-all">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                        <div className="space-y-4">
                          <p className="text-[8px] font-black text-gray-600 uppercase tracking-[0.4em]">Auth_ID_Document</p>
                          <img src={signedUrls[`doc-${req.id}`]} className="w-full h-48 object-cover rounded-3xl border border-white/5 grayscale hover:grayscale-0 transition-all duration-700" alt="ID" />
                        </div>
                        <div className="space-y-4">
                          <p className="text-[8px] font-black text-gray-600 uppercase tracking-[0.4em]">Live_Selfie_Verification</p>
                          <img src={signedUrls[`self-${req.id}`]} className="w-full h-48 object-cover rounded-3xl border border-white/5 grayscale hover:grayscale-0 transition-all duration-700" alt="Selfie" />
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 w-full md:w-auto">
                        <button onClick={() => handleVerdict(req.id, req.user_id, true)} className="bg-white text-black font-black uppercase text-[10px] px-12 py-5 rounded-2xl hover:bg-emerald-500 hover:text-white transition-all shadow-xl active:scale-95">
                          CONCEDER_ACCESO
                        </button>
                        <button onClick={() => handleVerdict(req.id, req.user_id, false)} className="bg-transparent border border-red-500/50 text-red-500 font-black uppercase text-[10px] px-12 py-5 rounded-2xl hover:bg-red-500 hover:text-white transition-all active:scale-95">
                          RECHAZAR_INFILTRADO
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
        
        <footer className="pt-20 pb-10 opacity-10 text-center">
          <p className="text-[8px] tracking-[1.5em] uppercase">
            UMBRAL_SOVEREIGN_SYSTEM // ENCRYPTED_VAULT_ACCESS
          </p>
        </footer>
      </div>
    </main>
  );
}
