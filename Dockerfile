# Imagem de produção do portfólio (Next em modo standalone), servida pelo túnel da
# Cloudflare na foco-servidor-backup. Build: deploy/deploy.sh.
# Escuta só em localhost:3140 (rede do host; ver deploy/docker-compose.yml). Tem de ser
# "localhost": o Next monta os rewrites do proxy (/ → /pt) com esse nome, e um IP no
# lugar faz ele tratar o rewrite como site externo e tentar um proxy em HTTPS (erro 500).
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_OUTPUT=standalone SITE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 SITE_ENV=production PORT=3140 HOSTNAME=localhost
RUN groupadd -r -g 1001 site && useradd -r -u 1001 -g site site
COPY --from=build --chown=site:site /app/.next/standalone ./
COPY --from=build --chown=site:site /app/.next/static ./.next/static
COPY --from=build --chown=site:site /app/public ./public
USER site
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3140)+'/robots.txt').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
