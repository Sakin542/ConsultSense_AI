#!/usr/bin/env bash
# Replaces the database and the uploaded documents with a backup. Asks before it starts.
#
#   scripts/restore.sh backups/20261230T020000Z
set -euo pipefail
source=$(cd "${1:?give the backup folder}" && pwd)
cd "$(dirname "$0")/.."

compose=${COMPOSE:-docker compose -f docker-compose.prod.yml --env-file .env.production}
(cd "$source" && sha256sum --check --quiet SHA256SUMS)

read -r -p "This replaces the current data with $source. Type 'restore' to go on: " answer
[ "$answer" = restore ] || { echo "Nothing changed."; exit 1; }

$compose stop horizon scheduler
gzip -dc "$source/database.sql.gz" | $compose exec -T mysql sh -c \
  'export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
   mysql -uroot -e "DROP DATABASE \`$MYSQL_DATABASE\`; CREATE DATABASE \`$MYSQL_DATABASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
   exec mysql -uroot "$MYSQL_DATABASE"'
$compose exec -T "${APP:-app}" tar -C /var/www/html/storage/app -xzf - < "$source/uploads.tar.gz"
$compose start horizon scheduler
echo "Restored."
