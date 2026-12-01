#!/usr/bin/env bash
# Recebe uma versão nova enviada pelo GitHub Actions e reinicia o serviço school-grid.
#
# O pacote (já compilado no GitHub) chega pela entrada (stdin) da conexão SSH. A chave de deploy
# só consegue rodar ESTE script (command= no ~/.ssh/authorized_keys), nada mais no servidor.
#
# O pacote não traz o banco (backend/prisma/dev.db) nem o backend/.env: os do servidor ficam.
set -euo pipefail

PASTA="$HOME/school-grid"
export PATH="/opt/node/bin:$PATH"
PACOTE="$(mktemp)"
trap 'rm -f "$PACOTE"' EXIT

cat > "$PACOTE"
[ -s "$PACOTE" ] || { echo "pacote vazio"; exit 1; }
tar -tzf "$PACOTE" > /dev/null   # confere se chegou inteiro antes de mexer em algo

BANCO="$PASTA/backend/prisma/dev.db"
if [ -f "$BANCO" ]; then
  echo "==> copiando o banco (guarda as 20 últimas)"
  mkdir -p "$PASTA/backups"
  cp "$BANCO" "$PASTA/backups/dev-$(date -u +%Y%m%d-%H%M%S).db"
  ls -1t "$PASTA"/backups/dev-*.db | tail -n +21 | xargs -r rm -f
fi

echo "==> trocando o código"
sudo systemctl stop school-grid || true
rm -rf "$PASTA/backend/dist" "$PASTA/backend/node_modules" "$PASTA/frontend/dist"
tar -xzf "$PACOTE" -C "$PASTA"

echo "==> atualizando o banco"
(cd "$PASTA/backend" && node node_modules/prisma/build/index.js db push --skip-generate)

echo "==> reiniciando"
sudo systemctl start school-grid
for _ in $(seq 1 30); do
  sleep 1
  if curl -fsS http://127.0.0.1:3001/api/health > /dev/null 2>&1; then
    echo "==> no ar: $(cat "$PASTA/VERSAO" 2>/dev/null)"
    exit 0
  fi
done
echo "!! o School Grid Creator não subiu depois da atualização:"
journalctl -u school-grid -n 30 --no-pager -o cat || true
exit 1
