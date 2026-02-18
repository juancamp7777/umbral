"use client";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

export default function CreatorDashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Bienvenido, {user?.email?.split("@")[0]}
        </h1>
        <p className="text-gray-500">
          Aquí tienes el control total de tu ecosistema en Umbral.
        </p>
      </div>

      {/* TARJETAS DE ESTADO */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 uppercase">
            Estado de Cuenta
          </p>
          <p className="text-2xl font-bold text-green-600 mt-1">
            Activo (Premium)
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 uppercase">
            Comunidades
          </p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            Gestionar Espacios
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <p className="text-sm font-medium text-gray-500 uppercase">
            Ventas totales
          </p>
          <p className="text-2xl font-bold text-blue-600 mt-1">$0.00 USD</p>
        </div>
      </div>

      {/* ACCIONES RÁPIDAS */}
      <div className="bg-blue-600 rounded-2xl p-8 text-white flex flex-col md:flex-row items-center justify-between shadow-lg shadow-blue-200">
        <div>
          <h2 className="text-2xl font-bold">¿Listo para expandirte?</h2>
          <p className="opacity-90">
            Crea una nueva comunidad o añade productos digitales para tus
            miembros.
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
    </div>
  );
}
