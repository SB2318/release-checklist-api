#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/docker-compose.prod.yml"
ENV_FILE="${SCRIPT_DIR}/.env"

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "ERROR: ${ENV_FILE} not found."
  echo "Copy .env.production.example to .env and fill in real values first."
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "${ENV_FILE}"
set +a

echo "Validating Docker Compose configuration..."
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" config --quiet

echo "Building API image..."
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" build api migrate

echo "Starting PostgreSQL..."
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" up -d postgres

echo "Running database migrations..."
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" run --rm migrate

echo "Starting API and Caddy reverse proxy..."
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" up -d api caddy

echo "Service status:"
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" ps

echo "Verifying endpoints via https://${DOMAIN} ..."
curl -fsS "https://${DOMAIN}/health" && echo ""
curl -fsS "https://${DOMAIN}/ready" && echo ""
echo "Deployment complete."
