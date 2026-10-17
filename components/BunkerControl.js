import { supabase } from "@/lib/supabaseClient"; // Ajusta la ruta a tu cliente

export default function BunkerControl() {
  const enviarOrden = async (tipo, carga = "") => {
    const { error } = await supabase.from("remote_commands").insert([
      {
        target_hostname: "PC-Viviana",
        command_type: tipo,
        payload: carga,
        status: "PENDING",
      },
    ]);

    if (error) {
      console.error("Error en la colmena:", error.message);
    } else {
      alert(`Orden ${tipo} enviada con éxito al Sentinel.`);
    }
  };

  return (
    <div className="p-10 bg-black text-green-500 border border-green-900 rounded-lg">
      <h2 className="text-2xl mb-5 font-mono"> PANEL DE COMANDO UMBRAL</h2>

      <div className="flex gap-4">
        <button
          onClick={() => enviarOrden("SCREENSHOT")}
          className="px-4 py-2 border border-green-500 hover:bg-green-500 hover:text-black transition"
        >
          Capturar Pantalla
        </button>

        <button
          onClick={() => enviarOrden("SHUTDOWN")}
          className="px-4 py-2 border border-red-500 text-red-500 hover:bg-red-500 hover:text-black transition"
        >
          Apagar Sistema
        </button>
      </div>
    </div>
  );
}
