#!/bin/bash
set -e

cd "$(dirname "$0")/.."

echo "[rebuild-frontend] Stopping frontend container..."
docker compose stop frontend

echo "[rebuild-frontend] Rebuilding frontend image..."
docker compose build frontend

echo "[rebuild-frontend] Starting frontend container..."
docker compose up -d frontend

echo "[rebuild-frontend] Done. Tailing logs (Ctrl+C to exit)..."
docker compose logs -f frontend
