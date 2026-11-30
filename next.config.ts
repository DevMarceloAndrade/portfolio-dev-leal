import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 404 de caminho sem rota renderizado no servidor (src/app/global-not-found.tsx).
  experimental: {
    globalNotFound: true,
  },
  // As imagens OG leem as fontes do disco em tempo de execução.
  outputFileTracingIncludes: {
    "/**": ["./src/assets/og/*"],
  },
  // Endereços do site antigo que podem estar indexados ou salvos em algum lugar.
  async redirects() {
    return [
      { source: "/doc/privacy", destination: "/privacidade", permanent: true },
      { source: "/doc/terms", destination: "/termos", permanent: true },
      { source: "/project/:id", destination: "/#arquivo", permanent: true },
    ];
  },
};

export default nextConfig;
