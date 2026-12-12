#!/usr/bin/env bash
# Publica o commit atual (HEAD) na foco-servidor-backup: envia o código (git archive,
# só o que está versionado), gera a imagem lá e troca o container sem derrubar o túnel.
# Uso: deploy/deploy.sh [host-ssh]   (padrão: foco-servidor-backup)
set -euo pipefail
HOST="${1:-foco-servidor-backup}"
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Há mudanças não commitadas; o deploy publica só o HEAD." >&2
fi
TAG="$(git rev-parse --short HEAD)"
echo "→ enviando $TAG para $HOST"
ssh "$HOST" 'mkdir -p ~/portfolio/src ~/portfolio/cloudflared && rm -rf ~/portfolio/src/*'
git archive --format=tar HEAD | ssh "$HOST" 'tar -x -C ~/portfolio/src'
scp -q deploy/docker-compose.yml "$HOST":portfolio/docker-compose.yml
ssh "$HOST" bash -s -- "$TAG" <<'REMOTE'
set -euo pipefail
TAG="$1"
cd ~/portfolio
test -f cloudflared/config.yml || { echo "falta ~/portfolio/cloudflared/config.yml" >&2; exit 1; }
echo "→ build portfolio-web:$TAG"
# --network host: a cerca de saída do Foco corta a internet dos contêineres em ponte.
docker build -q --network host -t "portfolio-web:$TAG" src >/dev/null
TAG="$TAG" docker compose up -d --wait
docker image ls portfolio-web --format '{{.Tag}}' | tail -n +4 | xargs -r -I{} docker image rm -f "portfolio-web:{}" >/dev/null 2>&1 || true
echo "→ no ar: portfolio-web:$TAG"
docker compose ps --format '{{.Name}}\t{{.Status}}'
REMOTE
