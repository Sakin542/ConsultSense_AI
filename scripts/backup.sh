#!/usr/bin/env bash
# Saves the database and the uploaded documents to one folder, and deletes old copies.
#
#   scripts/backup.sh [folder]     default: ./backups
#
# Uses the production stack. For the development stack: COMPOSE="docker compose" APP=app scripts/backup.sh
set -euo pipefail
cd "$(dirname "$0")/.."

compose=${COMPOSE:-docker compose -f docker-compose.prod.yml --env-file .env.production}
keep=${KEEP_DAYS:-14}
root=${1:-backups}
target="$root/$(date -u +%Y%m%dT%H%M%SZ)"
umask 077
mkdir -p "$target.partial"
trap 'rm -rf "$target.partial"' EXIT

$compose exec -T mysql sh -c \
  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -uroot --single-transaction --routines --no-tablespaces "$MYSQL_DATABASE"' \
  | gzip > "$target.partial/database.sql.gz"
$compose exec -T "${APP:-app}" tar -C /var/www/html/storage/app -czf - . > "$target.partial/uploads.tar.gz"

# mysqldump writes this line last, so its absence means the dump was cut short.
gzip -dc "$target.partial/database.sql.gz" | tail -n 1 | grep -q 'Dump completed'

(cd "$target.partial" && sha256sum database.sql.gz uploads.tar.gz > SHA256SUMS)
mv "$target.partial" "$target"
find "$root" -mindepth 1 -maxdepth 1 -type d -name '20*Z' -mtime "+$keep" -exec rm -rf {} +
echo "Saved $target"
