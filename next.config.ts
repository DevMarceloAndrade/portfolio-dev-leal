import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
// A barra da Vercel (vercel.live + pusher) só existe nos previews: em produção a CSP não a libera.
// SITE_ENV=production vem da imagem Docker (deploy/), que serve o site no servidor próprio.
const isProdDeploy = process.env.VERCEL_ENV === "production" || process.env.SITE_ENV === "production";

/*
 * Content-Security-Policy estática, sem nonce (guia do Next 16:
 * node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md, "Without Nonces").
 * Nonce obrigaria toda página a renderizar por requisição, e o site é estático (SSG).
 * Por isso script-src mantém 'unsafe-inline': o Next injeta scripts inline do RSC
 * (self.__next_f). style-src também mantém 'unsafe-inline' (atributos style do React).
 *
 * Origens de fora, e por quê:
 * - Google Tag Manager e GA4 (GTM-M6D4ZBFG → G-W09Q9BNGBR), pela lista oficial do Google
 *   para GA4 com Google Signals (googletagmanager, google-analytics, analytics.google,
 *   doubleclick, google.com) e o modo de pré-visualização do GTM (tagmanager.google.com,
 *   gstatic, fonts.gstatic);
 * - a homologação do Foco, aberta num iframe pela vitrine ("Ver ao vivo aqui"), que
 *   antes faz um fetch no-cors para saber se o deploy responde (connect-src);
 * - a barra da Vercel, só nos previews (vercel.live, pusher); fora em produção.
 * Violações vão para /api/csp-report (report-to + report-uri), que só registra no log.
 * O grafo (three) não usa blob:/data: em textura, mas fica liberado em img/worker por
 * segurança das versões futuras; vídeos e imagens são do próprio domínio.
 */
const gtm = "https://www.googletagmanager.com https://*.googletagmanager.com";
const ga = "https://*.google-analytics.com https://*.analytics.google.com https://*.g.doubleclick.net https://*.google.com";
const vercelLive = isProdDeploy ? "" : "https://vercel.live";
const vercelAssets = isProdDeploy ? "" : "https://vercel.com";
const vercelFonts = isProdDeploy ? "" : "https://assets.vercel.com";
const pusher = isProdDeploy ? "" : "wss://ws-us3.pusher.com";
// Homologação do Foco: o iframe da vitrine e a checagem de rede (fetch no-cors) antes dele.
const foco = "https://foco-contabilidade.vercel.app";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${gtm} https://tagmanager.google.com ${vercelLive}`,
  // Handlers inline em atributo (onclick="…") nunca: o React não os usa e o GTM entra por <script>.
  "script-src-attr 'none'",
  `style-src 'self' 'unsafe-inline' https://tagmanager.google.com https://fonts.googleapis.com ${vercelLive}`,
  `img-src 'self' data: blob: ${gtm} ${ga} https://ssl.gstatic.com https://www.gstatic.com ${vercelLive} ${vercelAssets}`,
  `font-src 'self' data: https://fonts.gstatic.com ${vercelLive} ${vercelFonts}`,
  `connect-src 'self' ${foco} ${gtm} ${ga} ${vercelLive} ${pusher}${isDev ? " ws: http://localhost:*" : ""}`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  `frame-src ${foco} ${gtm} ${vercelLive}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "manifest-src 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests", "report-uri /api/csp-report", "report-to csp"]),
]
  .map((d) => d.replace(/\s+/g, " ").trim())
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Reporting-Endpoints", value: 'csp="/api/csp-report"' },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

/** Arquivos de public/ sem hash no nome: um dia de cache e uma semana servindo o antigo enquanto revalida. */
const publicAssetCache = { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" };

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Na imagem Docker (NEXT_OUTPUT=standalone) o build gera um server.js com só o necessário.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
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
    // CSS em <link> (folhas com hash, em cache entre páginas), não inline. Na rodada 8 o
    // inline ganhava no estudo; com o CSS mais enxuto da fase "sem cara de IA" (sem
    // marquee, halos, spotlight e cursor-glow) o A/B do Lighthouse mobile (2+2 execuções)
    // virou: home 87–91 → 92–93 (LCP 3,3–3,9 → 3,0 s, TBT menor) e /en 90–91 → 93; estudo
    // empatado (90–93 × 89–94). O inline mandava ~200 KB de CSS duas vezes (no <style> e no
    // payload RSC): o HTML da home caiu de 900 KB para 390 KB.
    inlineCss: false,
  },
  // As imagens OG leem as fontes do disco em tempo de execução.
  outputFileTracingIncludes: {
    "/**": ["./src/assets/og/*"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...["/about/:path*", "/projects/:path*", "/work/foco/:path*", "/hero/:path*", "/icons/:path*", "/screenshots/:path*", "/apple-touch-icon.png", "/apple-touch-icon-precomposed.png", "/favicon.ico", "/icon.svg"].map(
        (source) => ({ source, headers: [publicAssetCache] }),
      ),
    ];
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
