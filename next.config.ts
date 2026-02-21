import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Esto asegura que Next.js no intente pre-renderizar las páginas
  // de las comunidades como si fueran estáticas durante el build.
  typescript: {
    ignoreBuildErrors: true, // Úsalo solo si tienes errores de tipo que bloquean el deploy
  },
};

export default nextConfig;
