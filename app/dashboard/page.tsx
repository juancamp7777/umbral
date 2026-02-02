"use client";

import { useAuth } from "../context/AuthContext";

export default function DashboardPage() {
  const { role, isLoading } = useAuth();

  if (isLoading) return null;

  return (
    <div>
      <h1>Dashboard</h1>
      <p>Rol: {role}</p>
    </div>
  );
}
