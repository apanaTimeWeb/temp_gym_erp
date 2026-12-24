---
module_id: admin-dashboard/dashboard-overview
role: admin
domain: admin-dashboard
status: verified_offline_and_pg
db_ownership: consumer_read_only_tenant
migrations_added: 0
external_dependency_budget: 7
external_dependencies_used: 3
emitted_events: []
routes:
  - GET /api/v1/admin/dashboard/fetchDashboardStats
mock_scenarios_count: 8
last_updated: 2026-12-24
---

# `admin-dashboard/dashboard-overview` — Backend Feature Spec

## 1. Purpose & Ownership
Read-only administrative overview aggregating live `TENANT_DB` KPIs, Rule 118 P&L totals, monthly trends, branch leaderboard, expiring memberships, attendance trend, and active health alerts (`1/1` submodule of `admin-dashboard`).

## 2. Database Placement & Read-Only Joins (`TENANT_DB`)
Reads exclusively from authoritative `TENANT_DB` tables: `branches`, `tenant_settings`, `members`, `member_subscriptions`, `membership_plans`, `staff`, `store_products`, `inquiries`, `payments`, `payment_refunds`, `expenses`, `attendance_records`, `gym_health_alerts`. Zero writes, zero duplicate DDL (`0` migrations added).

## 3. Exact Route & Verb
| Method | Path | Controller | Status | Idempotent |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/admin/dashboard/fetchDashboardStats` | `AdminDashboardOverviewQueryController.fetchDashboardStats` | `HttpStatus.OK` | N/A (read-only) |

## 4. Auth, RBAC & Tenant Isolation
- Global `JwtAuthGuard` + `@Roles(UserRole.ADMIN)` + explicit `DashboardUnauthenticatedException` (`HttpStatus.UNAUTHORIZED`).
- Every SQL query scopes by `tenantContext.getGymId()` (`$1::uuid`) and optional verified `branchId` (`404` when absent in tenant).

## 5. Request Validation (DTO)
- `DashboardStatsQueryDto`: `range` (`8` presets incl. `custom`), optional `startDate`/`endDate` (`YYYY-MM-DD`, max `366` days), optional UUIDv4 `branchId`, optional `format` (`json` | `rag`).

## 6. Business Rules & Domain Helpers
- `resolveDashboardWindow`: resolves inclusive calendar dates in tenant `business_timezone` (`tenant_settings`, fallback `Asia/Kolkata`) and exact prior comparison period for branch trends.
- `computeRatePercent`: divide-by-zero safe (returns `0` when denominator `<= 0`).
- `deriveTrendDirection`: `UP | DOWN | FLAT` comparing current vs prior period net revenue.
- `mapAlertSeverity`: `CRITICAL|HIGH -> HIGH`, `WARNING|MEDIUM -> MEDIUM`, else `LOW`.

## 7. Pricing, Precision & Rule 118 P&L Parity
- **Recognized Revenue:** `payments.status IN ('PAID', 'COMPLETED', 'SETTLED')` (`deleted_at IS NULL`).
- **Finalized Refunds:** `payment_refunds.status IN ('PROCESSED', 'DISBURSED')` deducted across top-level totals, monthly `revenueTrend`, AND `branchLeaderboard`.
- **Recognized Expenses:** `expenses.status = 'APPROVED'` **ONLY** (never `status <> 'REJECTED'`).
- **Minor Units (Rule 109):** Emits `BIGINT` string fields (`*Minor`) + ISO-4217 `currency` alongside safe integer FE mirrors.

## 8. Caching Strategy (Rule 106)
- Redis key `admin_dashboard_overview:{gymId}:{branchId|ALL}:{range}:{startDate}:{endDate}`, TTL `45s`. Safely unwraps `CacheLookupResult<T>`.

## 9. Idempotency & Concurrency
- Read-only `GET` endpoint; `idempotencyRequired: false` per Rule 103.

## 10. Outbox Events & Audit Logs
- Read-only module; emits `0` events (`emittedEvents: []`).

## 11. Local RAG Projection (Rule 117 & Gate 13)
- Dedicated local mapper `overview-mappers/admin-dashboard-overview-rag.mapper.ts` renders `text/markdown; charset=utf-8` on `?format=rag`.

## 12. Error Taxonomy (Gate 7 `HttpStatus` Enums)
- `DASHBOARD.AUTH.UNAUTHENTICATED` (`401`), `DASHBOARD.RANGE.INVALID` (`400`), `DASHBOARD.BRANCH.NOT_FOUND` (`404`), `DASHBOARD.QUERY.FAILED` (`500`).

## 13. Timeouts & Resource Safety
- Every `QueryRunner` enforces `SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`, resets in `finally`, and releases.

## 14. SLA Registry & Rate Limiting
- `GET /api/v1/admin/dashboard/fetchDashboardStats`: `TIER_3_COMPLEX_SYNC` (`500ms`), `AUTHENTICATED_READ`, `idempotencyRequired: false`.

## 15. Internationalization (EN/HI Parity)
- 1:1 key parity across `overview-locales/{en,hi}/admin-dashboard-overview-{messages,errors}.json`.

## 16. Core Contract Budget (Gate 10)
- `3 / 7` approved slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 17. Mock Scenario Catalog (Gate 9)
- 8 canonical states in `DASHBOARD_OVERVIEW_MOCK_SCENARIOS`: `ACTIVE`, `EMPTY`, `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `TIMEOUT`, `SERVER_500`.

## 18. Security & Privacy Hygiene
- Zero raw SQL/stack leaks (`DASHBOARD.QUERY.FAILED`), `Cache-Control: no-store`, zero fake rows or estimated metrics.

## 19. Frontend Contract Drift (`FCR-*`)
- `FCR-113`..`FCR-116` logged in `backend/FRONTEND_CHANGE_REQUIRED.md` (zero frontend edits).

## 20. Verification Evidence (Disposable PostgreSQL + Static + Unit)
- `PROD_TS_COUNT=14`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`, `BAD_EXP_FILTER=0`
- `npm run type-check` -> exit `0`
- Scoped `eslint` -> exit `0`
- `npm run build` -> exit `0`
- `jest --runInBand src/backend-admin/admin-modules/admin-dashboard/dashboard-overview/` -> `2/2` suites, `5/5` tests passed
- `npm run test:sql-parity` -> `102` migrations / `101` entity files / `97` tables PASSED
- `npm run test:encoding` -> `2393` files clean UTF-8 without BOM
- `npm run locales:merge` -> `116` EN + `116` HI locale files merged
- Disposable PostgreSQL (`pg-verify-dashboard-overview.js`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `BR_OK=true`, `BR_OTHER=false`, `MEM=1/1`, `STAFF=1`, `PROD_LOW=1`, `INQ_OPEN=1`, `GROSS=150000`, `REF=20000`, `EXP_APPROVED=40000`, `NET=130000`, `TRENDS=6`, `BOARD=1`, `ATTEND=1`, `EXP_WEEK=1`, `ALERTS=1`, `PG_VERIFY_DASHBOARD_OVERVIEW_OK=true`, `CLEANED_DISPOSABLE_DBS=true` (fixed `ORDER BY` alias cast `42703` via CTE & re-verified)
- `FRONTEND_CLEAN=True`

## 21. Known Environment Limits
- Local Redis (`127.0.0.1:6379`) is offline (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip is host-deferred.
- Selenium, backend E2E, and HTTP API testing excluded per user instruction.

## 22. Rollback & Ownership Safety
- Additive domain module mounted in `BackendAdminModule`. Zero edits to base migrations or sibling modules.
