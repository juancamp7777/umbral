"use client";

// 🏷️ WHITE-LABEL — contexto de tenant (cliente)
// El tenant se resuelve en el server (layout) y se inyecta aquí como prop.
// Los componentes cliente (Header, Footer, landing…) leen marca/nombre/logo con useTenant().

import { createContext, useContext } from "react";
import type { Tenant } from "@/lib/tenant-constants";

const TenantContext = createContext<Tenant | null>(null);

export function TenantProvider({
  tenant,
  children,
}: {
  tenant: Tenant;
  children: React.ReactNode;
}) {
  return <TenantContext.Provider value={tenant}>{children}</TenantContext.Provider>;
}

export function useTenant(): Tenant | null {
  return useContext(TenantContext);
}
