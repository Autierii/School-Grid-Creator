#!/usr/bin/env bash
# Prepara o servidor (a mesma VM do Snagger no Google Cloud) para rodar o School Grid Creator.
# Roda uma vez só (pode repetir sem problema):
#
#   bash ~/school-grid/deploy/instalar.sh
#
# Depois disso, cada push na main chega pelo GitHub Actions (deploy/receber.sh).
# Instala o Node.js em /opt/node, cria o serviço school-grid (porta 3001, religa se cair)
# e publica em https://<nome-da-maquina>.<tailnet>.ts.net:8443 pelo Tailscale Funnel
# (a porta 443 é do Snagger e não é tocada).
set -euo pipefail

PASTA="$HOME/school-grid"
USUARIO="$(whoami)"
PORTA=3001
PORTA_PUBLICA=8443
passo() { echo; echo "==> $*"; }

if [ ! -x /opt/node/bin/node ]; then
  passo "Instalando o Node.js 22 (LTS) em /opt/node"
  BASE="https://nodejs.org/dist/latest-v22.x"
  TMP="$(mktemp -d)"
  curl -fsSL "$BASE/SHASUMS256.txt" -o "$TMP/SHASUMS256.txt"
  ARQ="$(grep -oE 'node-v[0-9.]+-linux-x64\.tar\.xz' "$TMP/SHASUMS256.txt" | head -1)"
  curl -fsSL "$BASE/$ARQ" -o "$TMP/$ARQ"
  (cd "$TMP" && grep " $ARQ\$" SHASUMS256.txt | sha256sum -c -)
  sudo tar -xJf "$TMP/$ARQ" -C /opt
  sudo ln -sfn "/opt/${ARQ%.tar.xz}" /opt/node
  rm -rf "$TMP"
fi
/opt/node/bin/node -v

passo "Pastas e configuração"
mkdir -p "$PASTA/backend/prisma" "$PASTA/backups"
if [ ! -f "$PASTA/backend/.env" ]; then
  printf 'PORT=%s\n# GEMINI_API_KEY=\n' "$PORTA" > "$PASTA/backend/.env"
  echo "Criado $PASTA/backend/.env (coloque a GEMINI_API_KEY nele)"
fi
chmod 600 "$PASTA/backend/.env"

passo "Serviço school-grid (liga sozinho e religa se cair)"
sudo tee /etc/systemd/system/school-grid.service > /dev/null <<UNIT
[Unit]
Description=School Grid Creator
After=network-online.target
Wants=network-online.target

[Service]
User=$USUARIO
WorkingDirectory=$PASTA/backend
ExecStart=/opt/node/bin/node dist/src/index.js
Environment=NODE_ENV=production
# A VM tem 1 GB de RAM dividido com o Snagger
Environment=NODE_OPTIONS=--max-old-space-size=256
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable school-grid > /dev/null
if [ -f "$PASTA/backend/dist/src/index.js" ]; then sudo systemctl restart school-grid; fi

passo "Publicando na porta $PORTA_PUBLICA pelo Tailscale Funnel"
sudo tailscale funnel --bg --https=$PORTA_PUBLICA "http://127.0.0.1:$PORTA"
sudo tailscale funnel status

echo
echo "Pronto. Logs: journalctl -u school-grid -f"
