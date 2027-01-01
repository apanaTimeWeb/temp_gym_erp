---
feature: superadmin-billing-usage-meters-dashboard
owner_role: superadmin
domain: superadmin-billing
database: MASTER_DB
status: implemented-verified-offline-and-pg19
api_prefix: /api/v1/superadmin/usage-meters
core_dependency_slots: 4
---

# Superadmin Billing Usage Meters Dashboard — Backend Feature Contract

## 1. Purpose & Scope
Read-only dashboard endpoint aggregating daily per-tenant resource meters and pairing them with active plan quotas.

## 2. Owned Tables & Migrations
- `MASTER_DB.platform_usage_meters` (`1766477440000`, unchanged — zero new DDL needed).

## 3. Authorized Same-DB Read Joins
- `platform_gyms` (`INNER JOIN`, excludes soft-deleted gyms, `member_count` fallback)
- `platform_saas_subscriptions` (`LATERAL` latest active/trial/past-due contract for `expires_at`)
- `platform_saas_plans` (`member_limit`, `max_staff`, `db_limit_gb + binary_limit_gb`)

## 4. API Endpoint Inventory (`1` read-only route)
| Method | Path | Controller | Idempotency | SLA |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/superadmin/usage-meters` | Query | No | `TIER_3_COMPLEX_SYNC` (`500ms`) |

## 5. Auth & RBAC
`@Roles(UserRole.SUPERADMIN)` with `JwtAuthGuard` + `RolesGuard`; missing actor returns `401 USAGE_METER.AUTH.UNAUTHENTICATED`.

## 6. Counter vs Gauge Aggregation Semantics
- **Counters (`SUM` over `[from, to]`):** `sms_sent`, `whatsapp_sent`, `emails_sent`, `api_calls`
- **Gauges (latest `period_date DESC` snapshot via `DISTINCT ON`):** `sms_limit`, `whatsapp_limit`, `email_limit`, `api_calls_limit`, `db_mb`, `media_mb`, `active_members`, `total_members`, `staff_count` (never over-summed across days!)

## 7. Unit Conversion (Rule 122)
Storage meters stored as integer MB (`db_mb`, `media_mb` in `BIGINT metric_value`) convert cleanly to GB rounded to 2 decimal places (`MB / 1024`).

## 8. Date Window Contract (Rule 71)
- `this_month`: UTC 1st of month through today
- `this_week`: UTC Monday through Sunday
- `custom`: explicit `from`/`to` (`YYYY-MM-DD`, calendar-validated, `from <= to`, max `366` days)

## 9. Nullability & Optional Property Omission
`apiCallsLimit` is omitted when `api_calls_limit` meter row is absent (matching FE `UsageMeterSchema`). Missing counters/limits return honest `0`.

## 10. Pagination & Bounds
`buildPaginationMeta(total, page, limit)` (`default limit=50`, `max=200`).

## 11. Empty Window Behavior
When zero active gyms have meters in `[from, to]`, returns `[]` with `total: 0, totalPages: 0` (zero fabricated rows).

## 12. Transactions & Locking
Pure read-only queries (`GET` never writes state or requires `Idempotency-Key`).

## 13. Idempotency Policy
Not required on read-only `GET` (`Rule 103`).

## 14. Events & Audit Logging
None emitted (read-only surface).

## 15. Security & Privacy
Zero owner emails/phones/Aadhaar/GST selected; parameterized SQL everywhere; zero PII in `?format=rag`.

## 16. RAG Markdown Output
`GET /api/v1/superadmin/usage-meters?format=rag` uses local `mapUsageMetersToRag()` with escaped cells.

## 17. Error Codes
`USAGE_METER.AUTH.UNAUTHENTICATED`, `USAGE_METER.DATE_RANGE.INVALID`, `USAGE_METER.VALUE.OUT_OF_RANGE`.

## 18. Query Efficiency
Single CTE query (`filtered` → `counters` + `latest_raw`/`gauges` + `LATERAL` plan limit) — zero N+1 and zero join fan-out.

## 19. Localization
`usage-meters-dashboard-locales/{en,hi}/superadmin-billing-usage-meters-dashboard.json` (`3/3` keys).

## 20. Module Isolation & File Count
Rule 0H prefix `usage-meters-dashboard-*`, zero `exports:`, zero barrels, zero sibling TS imports. `13` prod TS files (`12` runtime + `1` migration).

## 21. Verification & Harness
Standalone harness, 8-state mock catalog, unit + contract specs. Live disposable PG 19 proof confirms counter SUM vs gauge latest snapshot, active plan quotas, date filtering, empty window, and `apiCallsLimit` omission.

## 22. Known Deferred Runtime Checks
Usage-meter ingestion producer/cron workers, Redis caching (`REDIS_ENABLED=false`), and live NestJS/Next.js HTTP + browser Playwright/Lighthouse runs are deferred to host runtime.
