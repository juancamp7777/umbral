"use client";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { useEffect, useState } from "react";

export default function CreatorProducts() {
  const { user, isLoading } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    async function getMyProducts() {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from("products")
          .select("*")
          .eq("user_id", user.id); // FILTRO CRÍTICO: Solo mis productos

        if (error) throw error;
        setProducts(data || []);
      } catch (err) {
        console.error("Error cargando productos:", err);
      } finally {
        setFetching(false);
      }
    }

    if (!isLoading && user) {
      getMyProducts();
    }
  }, [user, isLoading]);

  if (isLoading || fetching)
    return <div className="p-10 text-center">Cargando tu catálogo...</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Mis Productos</h1>
        <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
          + Nuevo Producto
        </button>
      </div>

      {products.length === 0 ? (
        <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-12 text-center text-gray-500">
          Aún no has publicado ningún producto.
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl shadow-sm border">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="p-4 font-semibold text-gray-700">Nombre</th>
                <th className="p-4 font-semibold text-gray-700">Precio</th>
                <th className="p-4 font-semibold text-gray-700">Estado</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr
                  key={p.id}
                  className="border-b last:border-0 hover:bg-gray-50"
                >
                  <td className="p-4">{p.name}</td>
                  <td className="p-4">${p.price}</td>
                  <td className="p-4">
                    <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full">
                      Activo
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
