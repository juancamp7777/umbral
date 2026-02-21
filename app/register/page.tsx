"use client";

import { useRouter } from "next/navigation";
import { useLang } from "@/context/LanguageContext";

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useLang();

  const handleSelectRole = (role: "member" | "creator") => {
    localStorage.setItem("selected_role", role);
    router.push("/login");
  };

  return (
    <main className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center px-6">
      <div className="max-w-4xl w-full text-center space-y-12">
        <div className="space-y-4">
          <h1 className="text-4xl md:text-6xl font-black tracking-tighter italic uppercase">
            {t.registerTitle}
          </h1>
          <p className="text-gray-400 text-lg font-medium">
            {t.registerSubtitle}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <button
            onClick={() => handleSelectRole("member")}
            className="group relative bg-white/[0.02] border border-white/10 p-10 rounded-[40px] text-left hover:bg-blue-600 transition-all duration-500 hover:scale-105 shadow-2xl"
          >
            <div className="text-4xl mb-6 group-hover:scale-110 transition-transform">
              👤
            </div>
            <h2 className="text-3xl font-black mb-4 uppercase italic tracking-tighter">
              {t.memberTitle}
            </h2>
            <p className="text-gray-400 group-hover:text-white/80 leading-relaxed font-medium">
              {t.memberDesc}
            </p>
          </button>

          <button
            onClick={() => handleSelectRole("creator")}
            className="group relative bg-white/[0.02] border border-white/10 p-10 rounded-[40px] text-left hover:bg-indigo-600 transition-all duration-500 hover:scale-105 shadow-2xl"
          >
            <div className="text-4xl mb-6 group-hover:scale-110 transition-transform">
              🚀
            </div>
            <h2 className="text-3xl font-black mb-4 uppercase italic tracking-tighter">
              {t.creatorTitle}
            </h2>
            <p className="text-gray-400 group-hover:text-white/80 leading-relaxed font-medium">
              {t.creatorDesc}
            </p>
          </button>
        </div>
      </div>
    </main>
  );
}
