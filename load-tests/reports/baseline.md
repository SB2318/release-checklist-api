# Baseline Load Test Report

## Status: Not Executed (Dedicated Database Required)

`k6` is installed locally (`k6.exe v2.4.0`), and the workload script is ready at [release-checklist.js](../release-checklist.js), but a live baseline benchmark could **not** be executed in this environment because:

- `.env` `DATABASE_URL` currently points to `eventra_db`, which belongs to another project (`users`, `events`, `bookings`, etc.) and does not contain the `releases` table.
- Existing database data must not be modified or migrated on top of another project's schema.

No numbers have been fabricated.

## How to Run the Baseline

1. Point `DATABASE_URL` in `.env` to a dedicated `release_checklist` PostgreSQL database (or start local PostgreSQL with `docker compose up -d postgres`).
2. Run migrations:
   ```bash
   npm run db:up
   ```
3. Start the API server (compiled build):
   ```bash
   npm run build
   npm start
   ```
4. Execute progressive concurrency runs (10, 25, 50, 100, 200, 300 VUs):
   ```powershell
   powershell -ExecutionPolicy Bypass -File load-tests/run-benchmarks.ps1 -ApiUrl "http://localhost:4000" -Duration "30s"
   ```

## Results Table (Populate After Running)

| VUs | Total Requests | RPS | Avg (ms) | p90 (ms) | p95 (ms) | Error % | Failed Checks | Dropped Iterations |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| 25 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| 50 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| 100 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| 200 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| 300 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |

## Bottleneck Analysis (To Be Completed After Measurement)

- First concurrency level with elevated errors: Pending live run.
- First concurrency level with unacceptable latency (`p95 > 500ms`): Pending live run.
- Primary bottleneck (`PostgreSQL` / `pg` pool saturation / GraphQL execution / Node event loop): Pending live run.
