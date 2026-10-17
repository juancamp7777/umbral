// components/PaywallModal.tsx

// 🛡️ 1. Definimos el "contrato" de datos (TypeScript Interface)
interface PaywallModalProps {
  isOpen: boolean; // Controla si el modal se ve o no
  onClose: () => void; // Función para cerrar el búnker de pago
}

// 🚀 2. Aplicamos el contrato al componente
export const PaywallModal = ({ isOpen, onClose }: PaywallModalProps) => {
  // Si el interruptor está apagado, no renderizamos nada
  if (!isOpen) return null;

  const packages = [
    {
      name: "Starter Cell",
      pts: 50,
      price: 9,
      link: "https://paypal.me/tuusuario/9",
    },
    {
      name: "Pro Reactor",
      pts: 250,
      price: 29,
      link: "https://paypal.me/tuusuario/29",
    },
    {
      name: "Infinite Core",
      pts: 1000,
      price: 99,
      link: "https://paypal.me/tuusuario/99",
    },
  ];

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#050505] border-2 border-emerald-500/50 p-8 rounded-[30px] max-w-md w-full shadow-[0_0_50px_rgba(16,185,129,0.2)]">
        <h2 className="text-emerald-500 font-black italic uppercase tracking-[0.2em] text-lg mb-4 animate-pulse">
          ⚠️ [ALERTA: NÚCLEO DE ENERGÍA AGOTADO]
        </h2>

        <p className="text-gray-400 font-mono text-[10px] mb-8 leading-relaxed uppercase tracking-widest">
          Arquitecto, el Oráculo ha entrado en modo de ahorro. Tu conexión con
          la Colmena requiere combustible de alta densidad para procesar
          auditorías. Babel permanece activo, pero el acceso estratégico está
          bloqueado.
        </p>

        <div className="space-y-4">
          {packages.map((pkg) => (
            <a
              key={pkg.name}
              href={pkg.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex justify-between items-center p-5 border border-emerald-500/20 hover:border-emerald-500 hover:bg-emerald-500/10 transition-all duration-300 rounded-2xl group"
            >
              <div>
                <div className="text-white font-black text-xs uppercase tracking-tighter">
                  {pkg.name}
                </div>
                <div className="text-emerald-500/50 text-[8px] font-bold italic">
                  {pkg.pts} UNIDADES DE ENERGÍA
                </div>
              </div>
              <div className="text-lg font-[1000] text-white italic">
                ${pkg.price}
              </div>
            </a>
          ))}
        </div>

        <button
          onClick={onClose}
          className="mt-8 w-full text-gray-600 hover:text-emerald-400 font-black text-[9px] uppercase tracking-[0.3em] transition-colors"
        >
          [ VOLVER_AL_MODO_BABEL ]
        </button>
      </div>
    </div>
  );
};
