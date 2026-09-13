#!/usr/bin/env bash
# SyncTunes launcher (Linux / macOS) — always exposes the app over the network.
# - Installs dependencies on first run
# - Starts backend + frontend dev servers (reachable on your LAN automatically)
# - Starts a free Cloudflare Quick Tunnel for each, so the app also gets a public HTTPS URL
# - Points the client/server at each other's tunnel URL and opens the public URL in a browser
#   (Microsoft Edge preferred if installed, otherwise the system default browser)
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

LOCAL_URL="http://localhost:5173"
CLOUDFLARED="$ROOT_DIR/tools/cloudflared"

ensure_deps() {
  local dir="$1"
  if [ ! -d "$dir/node_modules" ]; then
    echo "Installing dependencies in $dir ..."
    npm install --prefix "$dir"
  fi
}

ensure_env_file() {
  local dir="$1"
  if [ ! -f "$dir/.env" ] && [ -f "$dir/.env.example" ]; then
    cp "$dir/.env.example" "$dir/.env"
  fi
}

set_env_var() {
  # set_env_var <file> <KEY> <value>
  local file="$1" key="$2" value="$3"
  touch "$file"
  if grep -q "^${key}=" "$file" 2>/dev/null; then
    sed -i.bak "s|^${key}=.*|${key}=${value}|" "$file" && rm -f "${file}.bak"
  else
    echo "${key}=${value}" >> "$file"
  fi
}

ensure_cloudflared() {
  if [ -x "$CLOUDFLARED" ]; then return 0; fi
  mkdir -p "$ROOT_DIR/tools"
  case "$(uname -s)" in
    Linux)
      echo "Downloading cloudflared..."
      curl -sL -o "$CLOUDFLARED" "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64"
      chmod +x "$CLOUDFLARED"
      ;;
    Darwin)
      if command -v cloudflared >/dev/null 2>&1; then
        CLOUDFLARED="$(command -v cloudflared)"
      else
        echo "cloudflared not found. Install it with: brew install cloudflared"
        echo "Continuing with local/LAN access only."
        CLOUDFLARED=""
      fi
      ;;
    *)
      echo "Unsupported OS for auto-download of cloudflared; continuing with local/LAN access only."
      CLOUDFLARED=""
      ;;
  esac
}

wait_for_tunnel_url() {
  # wait_for_tunnel_url <logfile>
  local logfile="$1"
  for _ in $(seq 1 30); do
    local url
    url=$(grep -oE 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' "$logfile" 2>/dev/null | head -n1 || true)
    if [ -n "$url" ]; then echo "$url"; return 0; fi
    sleep 1
  done
  return 1
}

open_browser() {
  local url="$1"
  # Prefer Microsoft Edge, but fall back to whatever the system considers default.
  if command -v microsoft-edge-stable >/dev/null 2>&1; then
    microsoft-edge-stable "$url" >/dev/null 2>&1 &
  elif command -v microsoft-edge >/dev/null 2>&1; then
    microsoft-edge "$url" >/dev/null 2>&1 &
  elif [ "$(uname)" = "Darwin" ] && [ -d "/Applications/Microsoft Edge.app" ]; then
    open -a "Microsoft Edge" "$url"
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$url" >/dev/null 2>&1 &
  elif [ "$(uname)" = "Darwin" ]; then
    open "$url"
  else
    echo "Please open $url manually in your browser."
  fi
}

# ---------- 1. Dependencies & .env files ----------
ensure_deps "$ROOT_DIR"
ensure_deps "$ROOT_DIR/server"
ensure_deps "$ROOT_DIR/client"
ensure_env_file "$ROOT_DIR/server"
ensure_env_file "$ROOT_DIR/client"

# ---------- 2. cloudflared binary ----------
ensure_cloudflared

# ---------- 3. Start backend + frontend dev servers ----------
echo "Starting SyncTunes (backend :4000, frontend :5173)..."
npm run dev &
DEV_PID=$!

BACKEND_TUNNEL_PID=""
FRONTEND_TUNNEL_PID=""
cleanup() {
  kill "$DEV_PID" 2>/dev/null || true
  [ -n "$BACKEND_TUNNEL_PID" ] && kill "$BACKEND_TUNNEL_PID" 2>/dev/null || true
  [ -n "$FRONTEND_TUNNEL_PID" ] && kill "$FRONTEND_TUNNEL_PID" 2>/dev/null || true
}
trap cleanup EXIT

echo "Waiting for the local app to come up..."
ready=0
for _ in $(seq 1 60); do
  if curl -s -o /dev/null -w '%{http_code}' "$LOCAL_URL" 2>/dev/null | grep -q 200; then
    ready=1
    break
  fi
  sleep 1
done
if [ "$ready" -ne 1 ]; then
  echo "App didn't respond in time — it may still be starting; continuing anyway."
fi

# ---------- 4. Public tunnels (always expose over the network) ----------
BACKEND_URL=""
FRONTEND_URL=""
if [ -n "$CLOUDFLARED" ]; then
  echo "Opening Cloudflare Quick Tunnels for public internet access..."
  BACKEND_LOG=$(mktemp)
  FRONTEND_LOG=$(mktemp)

  "$CLOUDFLARED" tunnel --url http://localhost:4000 > "$BACKEND_LOG" 2>&1 &
  BACKEND_TUNNEL_PID=$!
  "$CLOUDFLARED" tunnel --url http://localhost:5173 > "$FRONTEND_LOG" 2>&1 &
  FRONTEND_TUNNEL_PID=$!

  BACKEND_URL=$(wait_for_tunnel_url "$BACKEND_LOG") || echo "Could not get a backend tunnel URL — falling back to LAN/localhost only."
  FRONTEND_URL=$(wait_for_tunnel_url "$FRONTEND_LOG") || echo "Could not get a frontend tunnel URL — falling back to LAN/localhost only."
fi

# ---------- 5. Wire the tunnel URLs into client/server config ----------
if [ -n "$BACKEND_URL" ]; then
  set_env_var "$ROOT_DIR/client/.env" "VITE_SERVER_URL" "$BACKEND_URL"
  echo "Backend public URL:  $BACKEND_URL"
fi
if [ -n "$FRONTEND_URL" ]; then
  set_env_var "$ROOT_DIR/server/.env" "CLIENT_ORIGIN" "http://localhost:5173,$FRONTEND_URL"
  # nodemon doesn't watch .env — nudge server.js's mtime so it auto-restarts and re-reads it
  touch "$ROOT_DIR/server/server.js"
  echo "Frontend public URL: $FRONTEND_URL"
  sleep 3   # give vite (.env watch) and nodemon (restart) a moment to pick up changes
fi

# ---------- 6. Open the browser (prefer the public URL; Edge preferred, not required) ----------
OPEN_URL="${FRONTEND_URL:-$LOCAL_URL}"
open_browser "$OPEN_URL"

echo ""
echo "SyncTunes is up:"
echo "  Local:  $LOCAL_URL"
[ -n "$FRONTEND_URL" ] && echo "  Public: $FRONTEND_URL  (share this link/QR with anyone, anywhere)"
echo "Press Ctrl+C to stop the app and tunnels."
wait "$DEV_PID"
