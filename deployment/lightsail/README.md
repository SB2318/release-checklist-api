# AWS Lightsail Deployment Guide

Single-instance deployment running Docker Compose with:
- **Caddy** (ports `80`/`443` only, automatic HTTPS)
- **Release Checklist API** (internal network only, non-root `node` user)
- **PostgreSQL 16** (internal network only, persistent named volume `pgdata`)
- **One-shot `migrate` service** (`node-pg-migrate up`)

## 1. Create or select a Lightsail Linux instance
1. In AWS Lightsail, create an **Ubuntu 24.04 LTS** instance.
   - **Memory note:** PostgreSQL 16 + Node.js API + Caddy run comfortably on **1 GB RAM + 1 GB swap** at idle, and **2 GB RAM / 2 vCPU** is recommended if building Docker images directly on the instance or running 100–300 VU k6 benchmarks. (512 MB can OOM during `docker build`.)
2. Attach a **Static IP** and point your DNS `A` record (`YOUR-DOMAIN`) to it.

## 2. Configure Lightsail firewall rules
In **Networking → IPv4 Firewall**:
- Allow **TCP `22`** (restrict source IP to your IP only).
- Allow **TCP `80`** (HTTP / Let's Encrypt ACME challenge & redirect).
- Allow **TCP `443`** (HTTPS).
- Do **NOT** open ports **`5432`** (PostgreSQL) or **`4000`** (API).

## 3. Connect via SSH
```bash
ssh ubuntu@YOUR_STATIC_IP
```

## 4. Install Docker and Docker Compose
```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
newgrp docker
docker --version
docker compose version
```

## 5. Clone the repository
```bash
sudo mkdir -p /opt/release-checklist-api
sudo chown "$USER:$USER" /opt/release-checklist-api
git clone https://github.com/SB2318/release-checklist-api.git /opt/release-checklist-api
cd /opt/release-checklist-api
```

## 6. Create production environment variables
```bash
cd deployment/lightsail
cp .env.production.example .env
chmod 600 .env
nano .env
```

Set real values for:
- `DOMAIN` (your DNS hostname)
- `POSTGRES_PASSWORD` (strong random password — e.g. `openssl rand -base64 32`)
- `CORS_ORIGIN` (your frontend origin, comma-separated if multiple)

Note: `DB_SSL` is `"false"` because PostgreSQL runs on the private internal Docker bridge network.

## 7. Deploy (PostgreSQL → Migrations → API → Caddy)
```bash
chmod +x deploy.sh
./deploy.sh
```

Or manually:
```bash
docker compose --env-file .env -f docker-compose.prod.yml up -d postgres
docker compose --env-file .env -f docker-compose.prod.yml run --rm migrate
docker compose --env-file .env -f docker-compose.prod.yml up -d --build api caddy
```

## 8. Verify deployed endpoints
```bash
curl https://YOUR-DOMAIN/health
curl https://YOUR-DOMAIN/ready
curl https://YOUR-DOMAIN/api-docs.json | head -c 300
curl -X POST https://YOUR-DOMAIN/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ releases { id name status } }"}'
```

Browser URLs:
- API: `https://YOUR-DOMAIN/`
- GraphQL: `https://YOUR-DOMAIN/graphql`
- Swagger UI: `https://YOUR-DOMAIN/api-docs`
- OpenAPI JSON: `https://YOUR-DOMAIN/api-docs.json`
- Health: `https://YOUR-DOMAIN/health`
- Readiness: `https://YOUR-DOMAIN/ready`

## 9. Verify PostgreSQL table, index, and migrations
```bash
docker compose --env-file .env -f docker-compose.prod.yml exec postgres \
  psql -U postgres -d release_checklist -c "\dt" -c "\di" -c "SELECT * FROM pgmigrations;"
```

## 10. Update to a new version
```bash
cd /opt/release-checklist-api
git pull
cd deployment/lightsail
./deploy.sh
```

## 11. Logs, restarts, and recovery
```bash
docker compose --env-file .env -f docker-compose.prod.yml ps
docker compose --env-file .env -f docker-compose.prod.yml logs -f api
docker compose --env-file .env -f docker-compose.prod.yml restart api
```

For backups and restores, see [backup-and-restore.md](backup-and-restore.md).
