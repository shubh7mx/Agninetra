#!/usr/bin/env bash
# ==============================================================================
# Agninetra / SIH26162 - one-command pull, build & deploy (homelab / LXC flavour)
#
# Kept outside version control on the server: the tracked deploy/deploy.sh
# targets a cloud VM layout (/var/www/sih + docker). This variant:
#   * resolves APP_DIR through symlinks (sih-up -> this file)
#   * starts redis-agninetra if present, else relies on in-app fallbacks
#   * resets runtime-generated tracked files so `git pull` never blocks
#   * hard-restarts the API (pycache purge) and reloads the web tier
#   * verifies API health AND that the served CSS asset exists on disk
# ==============================================================================
set -e

C=$'\033[0;36m'; G=$'\033[0;32m'; Y=$'\033[1;33m'; R=$'\033[0;31m'; N=$'\033[0m'

SELF="$(readlink -f "${BASH_SOURCE[0]}")"
APP_DIR="$(cd "$(dirname "$SELF")/.." && pwd)"
cd "$APP_DIR"

echo -e "\n${C}=====================================================${N}"
echo -e "${C}  Agninetra deploy  |  $APP_DIR${N}"
echo -e "${C}=====================================================${N}\n"

VENV=""
if [ -x "$APP_DIR/venv/bin/python3" ]; then VENV="$APP_DIR/venv"
elif [ -x "$APP_DIR/.venv/bin/python3" ]; then VENV="$APP_DIR/.venv"; fi

ECO="$APP_DIR/ecosystem.config.js"
[ -f "$APP_DIR/ecosystem.homelab.config.js" ] && ECO="$APP_DIR/ecosystem.homelab.config.js"

echo -e "${Y}[1/7]${N} supporting services"
if command -v docker >/dev/null 2>&1 && [ -f "$APP_DIR/docker-compose.yml" ]; then
  docker compose up -d redis postgres >/dev/null 2>&1 || true
  echo -e "${G}      docker services ensured${N}"
elif systemctl list-unit-files 2>/dev/null | grep -q '^redis-agninetra.service'; then
  systemctl is-active --quiet redis-agninetra || systemctl start redis-agninetra
  echo -e "${G}      redis reachable ($(redis-cli ping 2>/dev/null || echo 'no reply'))${N}"
else
  echo -e "${Y}      no redis unit - in-app fallback active${N}"
fi

echo -e "${Y}[2/7]${N} pulling latest code"
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git checkout -- apps/api/data apps/web/next-env.d.ts >/dev/null 2>&1 || true
  if ! git pull --rebase origin main 2>/dev/null; then
    git fetch origin main >/dev/null 2>&1 || true
    git rebase origin/main >/dev/null 2>&1 \
      || { git reset --hard origin/main >/dev/null 2>&1 && echo -e "${Y}      aligned to origin/main${N}"; } \
      || echo -e "${Y}      pull skipped${N}"
  fi
else
  echo -e "${Y}      not a git repo - skipping${N}"
fi

echo -e "${Y}[3/7]${N} python dependencies"
if [ -n "$VENV" ]; then
  "$VENV/bin/python3" -m pip install -r "$APP_DIR/apps/api/requirements.txt" \
      --quiet --disable-pip-version-check
  echo -e "${G}      backend deps ready${N}"
else
  echo -e "${R}      no venv found - skipping${N}"
fi

echo -e "${Y}[4/7]${N} hard-restarting API"
find "$APP_DIR/apps/api" -type d -name '__pycache__' -exec rm -rf {} + 2>/dev/null || true
pm2 restart sih26162-api --update-env >/dev/null 2>&1 \
  || pm2 start "$ECO" --only sih26162-api >/dev/null 2>&1 || true
echo -e "${G}      api restarted with fresh code${N}"

echo -e "${Y}[5/7]${N} building web"
export NODE_OPTIONS="--max-old-space-size=2048"
( cd "$APP_DIR/apps/web" && npm run build )
echo -e "${G}      build complete${N}"

echo -e "${Y}[6/7]${N} reloading web tier"
pm2 reload sih26162-web >/dev/null 2>&1 \
  || pm2 restart sih26162-web >/dev/null 2>&1 \
  || pm2 start "$ECO" --only sih26162-web >/dev/null 2>&1 || true
pm2 save --force >/dev/null 2>&1
echo -e "${G}      web reloaded + process list saved${N}"

sleep 3
echo ""
echo -e "${C}-- health ------------------------------------------${N}"
if curl -sf http://127.0.0.1:8000/api/v1/health >/dev/null 2>&1; then
  echo -e "${G}  api   : OK${N}"
else
  echo -e "${R}  api   : FAIL - pm2 logs sih26162-api${N}"
fi
WEB_CODE=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/ 2>/dev/null || echo 000)
CSS=$(curl -s http://127.0.0.1:3000/ 2>/dev/null | grep -oE '[A-Za-z0-9_-]+\.css' | sort -u | head -1)
if [ "$WEB_CODE" = "200" ] && [ -n "$CSS" ] && [ -f "$APP_DIR/apps/web/.next/static/chunks/$CSS" ]; then
  echo -e "${G}  web   : OK (asset $CSS)${N}"
else
  echo -e "${R}  web   : problem (http $WEB_CODE, asset '${CSS:-none}')${N}"
fi
echo ""
pm2 status | head -8
