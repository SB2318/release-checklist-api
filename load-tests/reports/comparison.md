# Benchmark Comparison Report (Baseline vs. Hardened)

## Status: Not Executed Yet

No live benchmark numbers have been recorded yet because:
1. Local `.env` points to `eventra_db` (another project's database without the `releases` table), and the local PostgreSQL user does not have `CREATEDB` permission (`42501 permission denied to create database`).
2. AWS CLI (`aws`) is not installed and no Lightsail host / SSH target has been provided yet.

No results have been fabricated or estimated.

## Valid Baseline Distinction (from Git History)

Git history **does** preserve the pre-hardening implementation at commit **`3b9e8c2`** (`feat: implement GraphQL API for release management with resolvers and service integration`), before:
- GraphQL depth and complexity validation rules
- Configurable `pg` pool timeouts / `statement_timeout`
- Production CORS allowlist and explicit JSON body limit
- `/ready` database readiness endpoint
- Swagger UI / OpenAPI docs

To run a valid before/after comparison on the **same Lightsail instance and database**:
1. Benchmark commit `3b9e8c2` with `load-tests/run-benchmarks.ps1` → save to `baseline.md`.
2. Deploy current `HEAD` and run the identical workload → save to `optimized.md`.
3. Fill in the measured comparison table below.

## Comparison Table

| Metric | Baseline (`3b9e8c2`) | Hardened (`HEAD`) |
|---|---|---|
| Maximum stable concurrency | Pending measurement | Pending measurement |
| Highest tested concurrency | Pending measurement | Pending measurement |
| Requests per second | Pending measurement | Pending measurement |
| Average latency (ms) | Pending measurement | Pending measurement |
| p90 latency (ms) | Pending measurement | Pending measurement |
| p95 latency (ms) | Pending measurement | Pending measurement |
| Error rate (%) | Pending measurement | Pending measurement |
| Failed checks | Pending measurement | Pending measurement |
| Dropped iterations | Pending measurement | Pending measurement |
