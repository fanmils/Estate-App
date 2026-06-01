#!/bin/bash
set -e

cd "$(dirname "$0")/.."

echo "[rebuild-backend] Stopping backend container..."
docker compose stop backend

echo "[rebuild-backend] Rebuilding backend image..."
docker compose build backend

echo "[rebuild-backend] Starting backend container..."
docker compose up -d backend

echo "[rebuild-backend] Done. Tailing logs (Ctrl+C to exit)..."
docker compose logs -f backend
