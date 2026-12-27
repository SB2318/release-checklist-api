# Baseline Load Test Report (Local Hardened Build)

## Environment

- **Date:** 2026-12-27
- **Target:** `http://127.0.0.1:4000` (compiled production build `node dist/server.js`)
- **Database:** Local PostgreSQL (`release_checklist`) with `1798355081171_create-releases-table` migrated
- **Pool config:** `DB_POOL_MAX=10`, `DB_IDLE_TIMEOUT_MS=30000`, `DB_CONNECTION_TIMEOUT_MS=5000`, `DB_QUERY_TIMEOUT_MS=10000`
- **Tool:** `k6.exe v2.4.0`
- **Script:** [load-tests/release-checklist.js](../release-checklist.js) (`15s` per VU level)
- **Workload per iteration:** `listReleases` → `createRelease` → `getRelease` → `toggleReleaseStep` (on) → `updateRelease` → `toggleReleaseStep` (off) → `deleteRelease`
- **Post-test database state:** `0` leftover rows in `releases`

> **Note:** This benchmark ran against the **current hardened implementation (`HEAD`)** locally, not the pre-hardening commit (`3b9e8c2`) and not AWS Lightsail. Raw summaries are saved in `load-tests/reports/raw/summary-<vus>vus.json`.

## Measured Results

| VUs | Total Requests | RPS | Avg (ms) | p90 (ms) | p95 (ms) | Max (ms) | HTTP Error % | GraphQL Error % | Failed Checks | Dropped Iterations | Thresholds |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 10 | 4,390 | 287.98 | 5.64 | 8.92 | 12.30 | 284.17 | 0.00% | 0.00% | 0 / 13,168 | 0 | PASS |
| 25 | 11,005 | 725.98 | 5.42 | 11.32 | 14.39 | 38.04 | 0.00% | 0.00% | 0 / 33,013 | 0 | PASS |
| 50 | 19,664 | 1,292.18 | 9.52 | 22.14 | 27.63 | 110.13 | 0.00% | 0.00% | 0 / 58,990 | 0 | PASS |
| 100 | 19,636 | 1,279.62 | 48.19 | 80.30 | 91.91 | 161.35 | 0.00% | 0.00% | 0 / 58,906 | 0 | PASS |
| 200 | 15,527 | 995.92 | 167.77 | 274.77 | 314.13 | 501.09 | 0.00% | 0.00% | 0 / 46,579 | 0 | PASS |
| 300 | 15,149 | 974.72 | 271.08 | 462.75 | 572.70 | 1,155.33 | 0.00% | 0.00% | 0 / 45,445 | 0 | FAIL (`p90`/`p95`) |

## Bottleneck Analysis

- **Peak throughput:** **1,292.18 RPS** at **50 VUs** (`p95 = 27.63 ms`, `0.00%` errors).
- **Highest tested stable concurrency (all thresholds passing):** **200 VUs** (`p90 = 274.77 ms < 300 ms`, `p95 = 314.13 ms < 500 ms`, `0.00%` errors, `0` failed checks).
- **First significant latency degradation:** Between **50 and 100 VUs** — average latency increased ~5× (`9.52 ms` → `48.19 ms`) while throughput plateaued at ~1,280 RPS.
- **First threshold breach:** **300 VUs** (`p90 = 462.75 ms`, `p95 = 572.70 ms`), while HTTP and GraphQL error rates stayed at **0.00%** (`0 / 45,445` failed checks).
- **Likely bottleneck:** `DB_POOL_MAX=10` connection-pool queuing under high concurrency, compounded by the unbounded `releases` query returning every concurrently active row on each iteration (`data_received` reached 41 MB in 15s at 300 VUs).
