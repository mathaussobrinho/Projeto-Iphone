#!/bin/bash
set -euo pipefail
cd /opt/assistente
DB=infra-db-1
PGPASS=$(grep '^POSTGRES_PASSWORD=' .env | cut -d= -f2-)
docker stop infra-api-1 2>/dev/null || true
docker exec -e PGPASSWORD="$PGPASS" "$DB" psql -U assistente -d postgres -c \
  "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'assistente' AND pid <> pg_backend_pid();"
docker exec -e PGPASSWORD="$PGPASS" "$DB" psql -U assistente -d postgres -c "DROP DATABASE IF EXISTS assistente;"
docker exec -e PGPASSWORD="$PGPASS" "$DB" psql -U assistente -d postgres -c "CREATE DATABASE assistente;"
sed '/transaction_timeout/d' /tmp/assistente-migrate.sql | docker exec -e PGPASSWORD="$PGPASS" -i "$DB" \
  psql -U assistente -d assistente -v ON_ERROR_STOP=1 2>&1 | tail -15
docker start infra-api-1
sleep 4
curl -sf http://127.0.0.1:5080/health
echo
curl -sf -H "Authorization: Bearer $(grep EXTERNAL_API_KEY .env | cut -d= -f2-)" \
  http://127.0.0.1:5080/api/finance/summary | head -c 200
echo