"use client";

import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function CreatorDashboard() {
  const { user, isLoading } = useAuth();

  const [balance, setBalance] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function loadFinancialData() {
      if (!user) return;

      try {
        // Balance
        const { data: balanceData } = await supabase
          .from("creator_balances")
          .select("*")
          .eq("creator_id", user.id)
          .single();

        setBalance(balanceData);

        // Transacciones
        const { data: transactionsData } = await supabase
          .from("creator_transactions")
          .select("*")
          .eq("creator_id", user.id)
          .order("created_at", { ascending: false });

        setTransactions(transactionsData || []);
      } catch (err) {
        console.error("Error cargando datos financieros:", err);
      } finally {
        setLoadingData(false);
      }
    }

    if (!isLoading && user) {
      loadFinancialData();
    }
  }, [user, isLoading]);

  if (isLoading || loadingData)
    return <div className="p-10 text-center">Cargando Dashboard...</div>;

  return (
    <div className="space-y-10 p-8 max-w-6xl mx-auto">
      {/* HEADER */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Bienvenido, {user?.email?.split("@")[0]}
        </h1>
        <p className="text-gray-500">
          Aquí tienes el control total de tu ecosistema en Umbral.
        </p>
      </div>

      {/* TARJETAS FINANCIERAS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border">
          <p className="text-sm text-gray-500 uppercase">Balance Disponible</p>
          <p className="text-2xl font-bold text-green-600 mt-1">
            ${balance?.available_balance || 0}
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border">
          <p className="text-sm text-gray-500 uppercase">Total Ganado</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">
            ${balance?.total_earned || 0}
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border">
          <p className="text-sm text-gray-500 uppercase">Transacciones</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {transactions.length}
          </p>
        </div>
      </div>

      {/* ACCIONES RÁPIDAS */}
      <div className="bg-blue-600 rounded-2xl p-8 text-white flex flex-col md:flex-row items-center justify-between shadow-lg">
        <div>
          <h2 className="text-2xl font-bold">Expande tu Imperio</h2>
          <p className="opacity-90">
            Crea una comunidad o añade productos digitales.
          </p>
        </div>
        <div className="mt-6 md:mt-0 flex gap-4">
          <Link
            href="/creator/communities"
            className="bg-white text-blue-600 px-6 py-3 rounded-xl font-bold hover:bg-gray-100 transition"
          >
            Nueva Comunidad
          </Link>
          <Link
            href="/creator/products"
            className="bg-blue-800 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-900 transition border border-blue-400"
          >
            Subir Producto
          </Link>
        </div>
      </div>

      {/* HISTORIAL DE INGRESOS */}
      <div>
        <h2 className="text-xl font-bold mb-4">Historial de Ingresos</h2>

        {transactions.length === 0 ? (
          <div className="bg-gray-50 border-2 border-dashed rounded-xl p-8 text-center text-gray-500">
            Aún no tienes transacciones registradas.
          </div>
        ) : (
          <div className="overflow-x-auto bg-white rounded-xl shadow-sm border">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-4">Fecha</th>
                  <th className="p-4">Tipo</th>
                  <th className="p-4">Monto</th>
                  <th className="p-4">Estado</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id} className="border-b">
                    <td className="p-4">
                      {new Date(t.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4">{t.type}</td>
                    <td className="p-4 font-semibold">${t.amount}</td>
                    <td className="p-4">{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
