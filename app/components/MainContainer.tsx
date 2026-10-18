"use client";

import { usePathname } from "next/navigation";

/**
 * Contenedor del contenido principal.
 * En la portada "/" no aplica el padding superior (no hay ticker/header),
 * para que el núcleo de filamentos ocupe la pantalla completa, limpio.
 * En el resto del sitio mantiene el pt-8 de siempre.
 */
export default function MainContainer({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return <main className={pathname === "/" ? "" : "pt-8"}>{children}</main>;
}
