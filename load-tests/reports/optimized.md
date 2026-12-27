# Optimized Load Test Report (Hardened Implementation)

## Measured Local Results (Current `HEAD`)

Run against `node dist/server.js` and local PostgreSQL (`release_checklist`) with `DB_POOL_MAX=10`, GraphQL depth/complexity limits, production CORS, `100kb` JSON body limit, and atomic single-statement `toggleStep` SQL.

| Metric | Measured Value (Local) |
|---|---|
| Peak throughput | **1,292.18 RPS** (at 50 VUs, `p95 = 27.63 ms`) |
| Highest tested stable concurrency (`p90 < 300ms`, `p95 < 500ms`, errors `< 1%`) | **200 VUs** |
| Highest tested concurrency | **300 VUs** (`p95 = 572.70 ms`, `0.00%` errors) |
| Error rate (10–300 VUs) | **0.00%** (0 failed checks across all 6 runs) |
| Dropped iterations (10–300 VUs) | **0** |

## Hardening Changes Present in This Build

- Configurable `pg` pool timeouts (`DB_IDLE_TIMEOUT_MS=30000`, `DB_CONNECTION_TIMEOUT_MS=5000`, `DB_QUERY_TIMEOUT_MS=10000`, `statement_timeout`).
- GraphQL AST validation rules (`GRAPHQL_MAX_DEPTH=5`, `GRAPHQL_MAX_COMPLEXITY=100`).
- Production CORS allowlist (`CORS_ORIGIN`), explicit JSON body limit (`REQUEST_BODY_LIMIT=100kb`), disabled `x-powered-by`.
- `/ready` database readiness endpoint alongside `/health` liveness endpoint.
- Single-statement atomic `toggleStep` SQL update with parameterized queries and zero N+1 behavior.

## Recommended Next Optimization (Evidence-Based)

Based on the measured plateau after 50 VUs (`1,292.18 RPS` at 50 VUs → `1,279.62 RPS` at 100 VUs → `974.72 RPS` at 300 VUs):
1. Add optional pagination (`limit`/`offset`) to `releases` so list responses stay bounded as row count grows.
2. Benchmark higher `DB_POOL_MAX` values (e.g., `20`) **on the target AWS Lightsail instance** where CPU/RAM limits differ from local hardware.

## Pending: AWS Lightsail Benchmark

Re-run the identical script after deploying to AWS Lightsail:

```powershell
powershell -ExecutionPolicy Bypass -File load-tests/run-benchmarks.ps1 -ApiUrl "https://YOUR-DOMAIN" -Duration "30s" -OutDir "load-tests/reports/raw-lightsail"
```
