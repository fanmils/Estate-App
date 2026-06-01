#!/bin/bash
set -e

cd "$(dirname "$0")/.."

echo "[rebuild-all] Stopping frontend and backend containers..."
docker compose stop frontend backend

echo "[rebuild-all] Rebuilding all images..."
docker compose build

echo "[rebuild-all] Starting all services..."
docker compose up -d

echo "[rebuild-all] Done. Tailing logs (Ctrl+C to exit)..."
docker compose logs -f frontend backend
