# Optimized Load Test Report

## Status: Not Executed (Dedicated Database Required)

A live optimized benchmark could **not** be executed yet because `.env` `DATABASE_URL` currently points to `eventra_db` (another project's database without the `releases` table).

No numbers have been fabricated.

## Comparison Table (Populate After Running Baseline & Optimized)

| Metric | Baseline | Optimized |
|---|---|---|
| Maximum stable concurrency | Pending measurement | Pending measurement |
| Requests per second | Pending measurement | Pending measurement |
| p95 latency | Pending measurement | Pending measurement |
| Error rate | Pending measurement | Pending measurement |

## Hardening Changes Already Applied (Static Audit)

- Configurable `pg` pool timeouts (`DB_IDLE_TIMEOUT_MS`, `DB_CONNECTION_TIMEOUT_MS`, `DB_QUERY_TIMEOUT_MS`, `statement_timeout`) and `DB_SSL` support for Neon.
- GraphQL AST validation rules enforcing query depth (`GRAPHQL_MAX_DEPTH=5`) and query complexity (`GRAPHQL_MAX_COMPLEXITY=100`).
- Production CORS allowlist via `CORS_ORIGIN`, explicit JSON body limit (`REQUEST_BODY_LIMIT=100kb`), and disabled `x-powered-by`.
- Added `/ready` database readiness endpoint alongside `/health` liveness endpoint.
- Preserved single-statement atomic `toggleStep` SQL updates and parameterized queries with zero N+1 behavior.

## How to Populate This Report

Run the same script against the optimized build and compare the JSON summaries in `load-tests/reports/raw/`:

```powershell
powershell -ExecutionPolicy Bypass -File load-tests/run-benchmarks.ps1 -ApiUrl "http://localhost:4000" -Duration "30s" -OutDir "load-tests/reports/raw-optimized"
```
