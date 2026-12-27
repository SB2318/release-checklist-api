# Release Checklist API

A production-ready GraphQL backend for managing software releases and tracking completion of nine predefined checklist steps.

## Overview

Each release contains:

- Name (required, 1–255 characters)
- Release date and time (required)
- Additional information (optional, nullable)
- Nine predefined checklist steps (shared in application code)
- Dynamically calculated release status (never stored in PostgreSQL)

| Condition | Status |
|---|---|
| No completed steps | `PLANNED` |
| At least one, fewer than all nine steps completed | `ONGOING` |
| All nine steps completed | `DONE` |

## Technology Stack

- Node.js 22 + Express 5 + TypeScript
- Apollo Server v6 + GraphQL 17
- PostgreSQL 16 with `pg` (parameterized SQL, no ORM)
- `node-pg-migrate` for database migrations
- Swagger UI / OpenAPI 3.0.3
- Zod for configuration and input validation
- Vitest + Supertest for automated testing
- Docker + Docker Compose + Caddy (HTTPS reverse proxy)
- AWS Lightsail hosting
- k6 for load testing

## Architecture

```text
Internet
   │
Domain / IP (Ports 80/443 only)
   │
Caddy Reverse Proxy (Automatic HTTPS)
   │
Release Checklist API (Node.js / Express / Apollo Server, non-root)
   │
Internal Docker Network (PostgreSQL port 5432 NOT publicly exposed)
   │
PostgreSQL 16 (Persistent Named Volume)
```

## HTTP Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Liveness check (HTTP `200`) |
| `GET` | `/ready` | Readiness check (PostgreSQL `SELECT 1`; HTTP `200` or `503`) |
| `POST` | `/graphql` | GraphQL API endpoint |
| `GET` | `/api-docs` | Interactive Swagger UI |
| `GET` | `/api-docs.json` | OpenAPI 3.0.3 specification |

## GraphQL API

### Queries
- `releases: [Release!]!` — list all releases ordered by `release_date ASC`
- `release(id: ID!): Release` — fetch one release by UUID

### Mutations
- `createRelease(name: String!, releaseDate: String!, additionalInfo: String): Release!`
- `updateRelease(id: ID!, additionalInfo: String): Release!`
- `toggleReleaseStep(releaseId: ID!, stepId: ID!): Release!`
- `deleteRelease(id: ID!): Boolean!`

## Local Setup

```bash
npm install
cp .env.example .env
```

Update `DATABASE_URL` in `.env` to point to a **dedicated** `release_checklist` PostgreSQL database (never run migrations against an unrelated database).

### Environment Variables

See [.env.example](.env.example):

| Variable | Default | Description |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `production`, or `test` |
| `PORT` | `4000` | HTTP server port |
| `DATABASE_URL` | *(required)* | PostgreSQL connection string (`postgres` hostname inside Docker) |
| `DB_SSL` | `false` | Set `false` for internal Docker networking; `true` only if TLS is required |
| `DB_POOL_MAX` | `10` | Maximum PostgreSQL pool connections |
| `DB_IDLE_TIMEOUT_MS` | `30000` | Idle client timeout in ms |
| `DB_CONNECTION_TIMEOUT_MS` | `5000` | Connection acquisition timeout in ms |
| `DB_QUERY_TIMEOUT_MS` | `10000` | Client query and PostgreSQL `statement_timeout` in ms |
| `CORS_ORIGIN` | `""` | Comma-separated allowed origins (blocks cross-origin in production when empty) |
| `REQUEST_BODY_LIMIT` | `100kb` | Maximum JSON request body size |
| `GRAPHQL_MAX_DEPTH` | `5` | Maximum GraphQL query depth |
| `GRAPHQL_MAX_COMPLEXITY` | `100` | Maximum GraphQL query complexity score |
| `GRAPHQL_INTROSPECTION` | dev: `true`, prod: `false` | Enable/disable GraphQL schema introspection |

## Database Migrations

```bash
npm run db:up
npm run db:down
npm run db:create -- <migration-name>
```

## Docker Compose (Local)

PostgreSQL runs on the internal Docker network only (port `5432` is not exposed to the host). A one-shot `migrate` service runs before `api` starts.

```bash
docker compose config
docker compose build
docker compose up -d
docker compose ps
docker compose logs -f api
```

## AWS Lightsail Deployment

See the full guide and files in [deployment/lightsail/](deployment/lightsail/README.md):
- [deployment/lightsail/README.md](deployment/lightsail/README.md) — step-by-step Lightsail deployment guide
- [deployment/lightsail/docker-compose.prod.yml](deployment/lightsail/docker-compose.prod.yml) — production Compose (PostgreSQL + migrate + API + Caddy)
- [deployment/lightsail/Caddyfile](deployment/lightsail/Caddyfile) — automatic HTTPS reverse proxy
- [deployment/lightsail/deploy.sh](deployment/lightsail/deploy.sh) — repeatable deployment script
- [deployment/lightsail/.env.production.example](deployment/lightsail/.env.production.example) — production env template
- [deployment/lightsail/backup-and-restore.md](deployment/lightsail/backup-and-restore.md) — backup and restore guide

Production URL formats (replace `YOUR-DOMAIN` after deployment):

```text
API: https://YOUR-DOMAIN/
GraphQL: https://YOUR-DOMAIN/graphql
Swagger: https://YOUR-DOMAIN/api-docs
Health: https://YOUR-DOMAIN/health
Readiness: https://YOUR-DOMAIN/ready
```

## Automated Tests

```bash
npx tsc --noEmit
npm test
npm run build
```

## Load Testing with k6

Run progressive concurrency benchmarks (10, 25, 50, 100, 200, 300 VUs) against the deployed Lightsail API:

```powershell
powershell -ExecutionPolicy Bypass -File load-tests/run-benchmarks.ps1 -ApiUrl "https://YOUR-DOMAIN" -Duration "30s"
```

Reports:
- [load-tests/reports/baseline.md](load-tests/reports/baseline.md) — measured local k6 results (10–300 VUs)
- [load-tests/reports/optimized.md](load-tests/reports/optimized.md) — hardened build summary & evidence-based recommendations
- [load-tests/reports/comparison.md](load-tests/reports/comparison.md) — local summary & pending Lightsail comparison

### Latest Local Benchmark (`k6 v2.4.0`, `15s` per level, `DB_POOL_MAX=10`)

| VUs | Total Reqs | RPS | Avg (ms) | p90 (ms) | p95 (ms) | Error % | Failed Checks |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 4,390 | 287.98 | 5.64 | 8.92 | 12.30 | 0.00% | 0 |
| 25 | 11,005 | 725.98 | 5.42 | 11.32 | 14.39 | 0.00% | 0 |
| 50 | 19,664 | 1,292.18 | 9.52 | 22.14 | 27.63 | 0.00% | 0 |
| 100 | 19,636 | 1,279.62 | 48.19 | 80.30 | 91.91 | 0.00% | 0 |
| 200 | 15,527 | 995.92 | 167.77 | 274.77 | 314.13 | 0.00% | 0 |
| 300 | 15,149 | 974.72 | 271.08 | 462.75 | 572.70 | 0.00% | 0 |

Peak throughput was **1,292.18 RPS at 50 VUs**; highest tested stable concurrency (all thresholds passing) was **200 VUs**; `p90`/`p95` thresholds were first crossed at **300 VUs** with **0.00% errors**. *(Lightsail production benchmarks are still pending deployment.)*
