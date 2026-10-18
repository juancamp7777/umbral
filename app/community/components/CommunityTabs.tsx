"use client";
import { useLang } from "../../context/LanguageContext";

// 🛡️ Cascarón Visual Blindado
export default function CommunityTabs({
  activeTab,      // 👈 Recibe el estado actual del slug
  setActiveTab,   // 👈 Recibe la función de cambio del slug
  hasCouncilAccess,
  children
}: {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  hasCouncilAccess: boolean;
  children: (tab: string) => React.ReactNode;
}) {
  const { lang } = useLang();

  const tabs = [
    { id: "feed", label: lang === "es" ? "Transmisiones" : "Transmissions", icon: "⚡" },
    { id: "comms", label: lang === "es" ? "Comunicaciones" : "Comms", icon: "📡" },
    { id: "arsenal", label: "Arsenal", icon: "⚔️" },
    { id: "misiones", label: lang === "es" ? "Misiones" : "Missions", icon: "🧬" },
    { id: "eventos", label: lang === "es" ? "Convergencias" : "Convergences", icon: "🗓️" },
    { id: "recursos", label: lang === "es" ? "Bóveda" : "Vault", icon: "📂" },
    { id: "miembros", label: lang === "es" ? "Nodos" : "Nodes", icon: "👥" },
  ];

  return (
    <div className="w-full space-y-12">
      <nav className="flex items-center gap-2 p-1.5 bg-white/[0.02] border border-white/5 rounded-2xl shadow-2xl overflow-x-auto no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)} // 👈 Usa tu función original
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-3 py-4 rounded-xl font-black uppercase text-[10px] tracking-[0.2em] transition-all duration-500 ${
              activeTab === tab.id
                ? "bg-blue-600 text-white shadow-[0_0_25px_rgba(147,51,234,0.4)] scale-[1.05]"
                : "text-gray-600 hover:text-white hover:bg-white/5"
            }`}
          >
            <span className="text-sm">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}

        <button
          onClick={() => hasCouncilAccess ? setActiveTab("council") : alert("Jerarquía Insuficiente")}
          className={`min-w-[160px] px-6 flex-none flex items-center justify-center gap-3 py-4 rounded-xl font-black uppercase text-[10px] tracking-[0.2em] transition-all duration-500 border ${
            activeTab === "council"
              ? "bg-fuchsia-600/20 border-fuchsia-500/50 text-fuchsia-500 shadow-[0_0_25px_rgba(217,70,239,0.3)]"
              : "bg-black border-white/5 text-gray-700 hover:border-purple-500/50 hover:text-white"
          }`}
        >
          🌑 {lang === "es" ? "CONSEJO" : "COUNCIL"}
        </button>
      </nav>

      <div className="relative animate-in fade-in slide-in-from-bottom-4 duration-700">
        {children(activeTab)}
      </div>
    </div>
  );
}
