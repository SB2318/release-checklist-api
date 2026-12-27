#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMPOSE_FILE="${SCRIPT_DIR}/docker-compose.prod.yml"
ENV_FILE="${SCRIPT_DIR}/.env"

MAX_ATTEMPTS=30
SLEEP_SECONDS=2

if [[ ! -f "${ENV_FILE}" ]]; then
  echo "ERROR: ${ENV_FILE} not found."
  echo "Copy .env.production.example to .env and fill in real values first."
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "${ENV_FILE}"
set +a

: "${DOMAIN:?DOMAIN must be set in .env}"
: "${POSTGRES_PASSWORD:?POSTGRES_PASSWORD must be set in .env}"
: "${CORS_ORIGIN:?CORS_ORIGIN must be set in .env}"

POSTGRES_USER="${POSTGRES_USER:-postgres}"
POSTGRES_DB="${POSTGRES_DB:-release_checklist}"

# URL-encode user, password, and DB name so reserved characters (@, :, /, ?, #) work safely.
if command -v node >/dev/null 2>&1; then
  ENC_USER="$(node -e "process.stdout.write(encodeURIComponent(process.argv[1]))" "${POSTGRES_USER}")"
  ENC_PASS="$(node -e "process.stdout.write(encodeURIComponent(process.argv[1]))" "${POSTGRES_PASSWORD}")"
  ENC_DB="$(node -e "process.stdout.write(encodeURIComponent(process.argv[1]))" "${POSTGRES_DB}")"
elif command -v python3 >/dev/null 2>&1; then
  ENC_USER="$(python3 -c "import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=''), end='')" "${POSTGRES_USER}")"
  ENC_PASS="$(python3 -c "import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=''), end='')" "${POSTGRES_PASSWORD}")"
  ENC_DB="$(python3 -c "import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=''), end='')" "${POSTGRES_DB}")"
else
  echo "ERROR: node or python3 is required to URL-encode DATABASE_URL credentials."
  exit 1
fi

export DATABASE_URL="postgresql://${ENC_USER}:${ENC_PASS}@postgres:5432/${ENC_DB}"

wait_for() {
  local description="$1"
  shift
  local attempt=1
  until "$@" >/dev/null 2>&1; do
    if (( attempt >= MAX_ATTEMPTS )); then
      echo "ERROR: Timed out waiting for ${description} after $((MAX_ATTEMPTS * SLEEP_SECONDS))s."
      return 1
    fi
    echo "Waiting for ${description} (${attempt}/${MAX_ATTEMPTS})..."
    sleep "${SLEEP_SECONDS}"
    attempt=$((attempt + 1))
  done
  echo "OK: ${description} is ready."
}

dc() {
  docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" "$@"
}

echo "Validating Docker Compose configuration..."
dc config --quiet

echo "Building API image..."
dc build api migrate

echo "Starting PostgreSQL (preserving existing pgdata volume)..."
dc up -d postgres

wait_for "PostgreSQL readiness" dc exec -T postgres pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}"

echo "Running database migrations..."
dc run --rm migrate

echo "Starting API and Caddy reverse proxy..."
dc up -d api caddy

wait_for "API /ready inside container" dc exec -T api node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/ready').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

wait_for "HTTPS /health on ${DOMAIN}" curl -fsS --max-time 5 "https://${DOMAIN}/health"
wait_for "HTTPS /ready on ${DOMAIN}" curl -fsS --max-time 5 "https://${DOMAIN}/ready"

echo "Service status:"
dc ps
echo "Deployment complete."
