#!/usr/bin/env bash
set -euo pipefail
export PATH="$HOME/.local/bin:$PATH"
cd "$(dirname "$0")"

PORT="${PORT:-3000}"

echo "🌙 啟動本機遊戲伺服器（Port ${PORT}）..."
PORT="$PORT" node server/index.js &
SERVER_PID=$!

cleanup() {
  echo ""
  echo "🛑 正在關閉伺服器與 Cloudflare Tunnel..."
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 1
echo "☁️ 啟動 Cloudflare Quick Tunnel（請稍候 3 秒取得公開網址）..."
cloudflared tunnel --protocol http2 --url "http://127.0.0.1:${PORT}"
