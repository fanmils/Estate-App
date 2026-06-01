#!/bin/bash
set -e

BACKUP_DIR="/home/deploy/backups"
DATE=$(date +%Y%m%d_%H%M%S)
FILENAME="estate_db_${DATE}.sql.gz"

mkdir -p "${BACKUP_DIR}"

echo "[$(date)] Starting backup..."
docker exec estate_db pg_dump -U deploy estatedb | gzip > "${BACKUP_DIR}/${FILENAME}"

SIZE=$(du -sh "${BACKUP_DIR}/${FILENAME}" | cut -f1)
echo "[$(date)] Backup successful: ${FILENAME} (${SIZE})"

# Retain last 7 days
find "${BACKUP_DIR}" -name "*.sql.gz" -mtime +7 -delete
echo "[$(date)] Cleanup complete. Current backups:"
ls -lh "${BACKUP_DIR}/"
