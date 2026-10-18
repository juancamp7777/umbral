export default function Loading() {
  return (
    <main className="min-h-screen bg-[#050505] flex flex-col items-center justify-center space-y-8">
      {/* Logo Umbral pulsando */}
      <div className="relative h-16 w-16 bg-blue-600 rounded-2xl flex items-center justify-center animate-pulse shadow-[0_0_40px_rgba(147,51,234,0.4)]">
        <span className="text-white font-black text-2xl">U</span>
      </div>

      <div className="space-y-3 flex flex-col items-center">
        <div className="h-2 w-48 bg-white/5 rounded-full overflow-hidden relative">
          <div className="absolute inset-0 bg-blue-600 w-1/3 animate-[loading_1.5s_infinite_ease-in-out]" />
        </div>
        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-600 animate-pulse">
          Sincronizando con el Umbral
        </p>
      </div>
    </main>
  );
}
