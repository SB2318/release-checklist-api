# Benchmark Comparison Report

## Current Status

- **Local hardened build (`HEAD`) vs local PostgreSQL (`release_checklist`):** **Executed** (see [baseline.md](baseline.md) and [optimized.md](optimized.md)).
- **Pre-hardening commit (`3b9e8c2`) comparison:** **Not executed yet** (keeping local and production environments strictly separated).
- **AWS Lightsail production benchmark:** **Pending deployment.**

## Local Measured Summary (`HEAD` on `release_checklist`)

| Metric | Value (50 VUs — Peak RPS) | Value (200 VUs — Highest Stable) | Value (300 VUs — Threshold Crossed) |
|---|---:|---:|---:|
| Total requests (15s) | 19,664 | 15,527 | 15,149 |
| Requests per second | 1,292.18 | 995.92 | 974.72 |
| Average latency (ms) | 9.52 | 167.77 | 271.08 |
| p90 latency (ms) | 22.14 | 274.77 | 462.75 |
| p95 latency (ms) | 27.63 | 314.13 | 572.70 |
| HTTP error rate | 0.00% | 0.00% | 0.00% |
| GraphQL error rate | 0.00% | 0.00% | 0.00% |
| Failed checks | 0 / 58,990 | 0 / 46,579 | 0 / 45,445 |
| Dropped iterations | 0 | 0 | 0 |

## Valid Before/After Comparison (Once Deployed to Lightsail)

Do not compare local numbers directly against AWS Lightsail numbers. To run a valid comparison on the **same Lightsail instance and database**:
1. Deploy pre-hardening commit `3b9e8c2` and run `load-tests/run-benchmarks.ps1`.
2. Deploy current `HEAD` and run the identical workload.
3. Update the table below with those two same-environment runs.

| Metric | Lightsail Baseline (`3b9e8c2`) | Lightsail Hardened (`HEAD`) |
|---|---|---|
| Maximum stable concurrency | Pending deployment | Pending deployment |
| Requests per second | Pending deployment | Pending deployment |
| p95 latency | Pending deployment | Pending deployment |
| Error rate | Pending deployment | Pending deployment |
