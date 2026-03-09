#!/bin/sh
set -e

echo "==========================================="
echo "Persistent Engineer V2 Web"
echo "==========================================="

# Run Prisma migrations using the bundled prisma CLI
echo "[entrypoint] Running database migrations..."
node node_modules/prisma/build/index.js migrate deploy 2>&1 || echo "[WARN] Migration skipped - DB may already be up to date"

# Start WebSocket bridge server in background
echo "[entrypoint] Starting WebSocket bridge server on port ${WS_PORT:-3001}..."
node dist/ws-server.js &
WS_PID=$!

# Start Next.js server
echo "[entrypoint] Starting Next.js server on port ${PORT:-3000}..."
exec node server.js
