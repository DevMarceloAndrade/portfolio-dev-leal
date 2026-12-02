import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // 480: o celular da vitrine (≈14rem em 2×) não precisa baixar a versão de 640.
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 480],
    // Next 16 só aceita 75 por padrão (o resto é arredondado): 85 deixa o texto
    // miúdo das capturas da vitrine nítido; 70, as fatias longas do celular.
    qualities: [70, 75, 85],
  },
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
      // O estudo 02 mudou de slug quando passou a contar o ecossistema do time (308).
      { source: "/trabalho/community-memory", destination: "/trabalho/ecossistema-de-ia", permanent: true },
      { source: "/en/work/community-memory", destination: "/en/work/team-ai-ecosystem", permanent: true },
    ];
  },
};

export default nextConfig;
