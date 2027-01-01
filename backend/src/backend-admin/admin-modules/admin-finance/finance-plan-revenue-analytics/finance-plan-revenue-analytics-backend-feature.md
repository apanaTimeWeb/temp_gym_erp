---
module_id: admin-finance/finance-plan-revenue-analytics
role: admin
domain: admin-finance
status: verified_offline_and_pg
db_ownership: consumer_read_only_tenant
migrations_added: 0
external_dependency_budget: 7
external_dependencies_used: 3
emitted_events: []
routes:
  - GET /api/v1/admin/plans/fetchPlanRevenue
mock_scenarios_count: 8
last_updated: 2026-12-29
---

# `admin-finance/finance-plan-revenue-analytics` — Backend Feature Spec

## 1. Purpose & Ownership
Read-only membership plan revenue attribution analytics (`10/13` in `admin-finance`). Zero sibling module coupling.

## 2. Database Placement (`TENANT_DB` Read-Only)
Reads from `membership_plans`, `member_subscriptions`, `tenant_settings`. Zero writes, `0` migrations added.

## 3. Exact Route & Verb
| Method | Path | Controller | Status | Idempotent |
| --- | --- | --- | --- | --- |
| `GET` | `/api/v1/admin/plans/fetchPlanRevenue` | `AdminFinancePlanRevenueAnalyticsQueryController.fetchPlanRevenue` | `HttpStatus.OK` | N/A |

## 4. Auth, RBAC & Tenant Isolation
- `@Roles(UserRole.ADMIN)` + explicit `PlanRevenueUnauthenticatedException` (`401`).
- Every SQL query scopes by `gym_id = $1::uuid`.

## 5. Request Validation (DTO)
- `PlanRevenueQueryDto`: `period` (`THIS_MONTH|LAST_MONTH|THIS_QUARTER|THIS_YEAR`), optional `search` (`<=80`), `sortKey`, `sortDir`, `page` (`>=1`), `limit` (`1..100`), `format` (`json|rag`).

## 6. Business Rules & Domain Helpers
- `resolvePlanRevenueWindow`: calendar bounds in tenant `business_timezone` (fallback `Asia/Kolkata`).
- `computeRenewalRate`: `(repeatMembers / distinctMembers) * 100` rounded to 1 decimal (`0` when denominator `<= 0`).

## 7. Data Provenance & Rule 109 Precision
- `tier`: authoritative `membership_plans.tier` enum (`BRONZE|SILVER|GOLD`).
- `totalRevenueMinor`: summed `member_subscriptions.paid_minor` (`status <> 'CANCELLED'`) inside period + safe integer mirror + ISO-4217 `currency`.
- `activeSubscriptions`: `status = 'ACTIVE'` count; `newSignups`: non-cancelled starts in period.

## 8. Caching Strategy (Rule 106)
- Redis key `admin_plan_revenue:{gymId}:period:{period}`, TTL `45s`, safely unwrapping `CacheLookupResult<T>`. Search/sort/pagination execute post-cache.

## 9. Idempotency & Concurrency
- Read-only `GET`; `idempotencyRequired: false` (Rule 103).

## 10. Outbox Events & Audit Logs
- Read-only; emits `0` events (`emittedEvents: []`).

## 11. Local RAG Projection (Rule 117 & Gate 13)
- Dedicated local mapper `plan-revenue-analytics-mappers/admin-finance-plan-revenue-analytics-rag.mapper.ts` renders `text/markdown; charset=utf-8`.

## 12. Error Taxonomy (Gate 7 `HttpStatus` Enums)
- `PLAN_REVENUE.AUTH.UNAUTHENTICATED` (`401`), `PLAN_REVENUE.QUERY.FAILED` (`500`).

## 13. Timeouts & Resource Safety
- `SET/RESET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}` with `finally` release.

## 14. SLA Registry & Rate Limiting
- `GET /api/v1/admin/plans/fetchPlanRevenue`: `TIER_3_COMPLEX_SYNC` (`500ms`), `AUTHENTICATED_READ`, `idempotencyRequired: false`.

## 15. Internationalization (EN/HI Parity)
- 1:1 key parity across `plan-revenue-analytics-locales/{en,hi}/admin-finance-plan-revenue-analytics-{messages,errors}.json`.

## 16. Core Contract Budget (Gate 10)
- `3 / 7` approved slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 17. Mock Scenario Catalog (Gate 9)
- 8 canonical states in `PLAN_REVENUE_MOCK_SCENARIOS`.

## 18. Security & Privacy Hygiene
- Zero raw SQL/stack leaks, `Cache-Control: no-store`, zero fake rows.

## 19. Frontend Contract Drift (`FCR-*`)
- `FCR-124`..`FCR-126` logged in `backend/FRONTEND_CHANGE_REQUIRED.md` (zero FE edits).

## 20. Verification Evidence (Disposable PostgreSQL + Static + Unit)
- `PROD_TS_COUNT=12`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`
- `npm run type-check` -> exit `0`
- Scoped `eslint` -> exit `0`
- `npm run build` -> exit `0`
- `jest --runInBand src/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/` -> `2/2` suites, `5/5` tests passed
- `npm run test:sql-parity` -> `102` migrations / `101` entity files / `97` tables PASSED
- `npm run test:encoding` -> `2474` files clean UTF-8 without BOM
- `npm run locales:merge` -> `122` EN + `122` HI locale files merged
- Disposable PostgreSQL (`pg-verify-plan-revenue.js`): `TENANT_MIGRATIONS_RUN=65`, `ROWS=1`, `TZ=Asia/Kolkata`, `TIER=GOLD`, `REV=180000`, `ACTIVE=2`, `NEW=2`, `DISTINCT=2`, `REPEAT=1`, `PG_VERIFY_PLAN_REVENUE_OK=true`, `CLEANED_DISPOSABLE_DBS=true`
- `FRONTEND_CLEAN=True`

## 21. Known Environment Limits
- Local Redis `6379` offline (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip host-deferred; zero Selenium/E2E/API testing per user rule.

## 22. Rollback & Ownership Safety
- Additive mount inside `AdminFinanceModule`; zero edits to base migrations or sibling modules.
- `2026-12-29` — Unit 21 parity audit: replaced raw numeric HTTP status codes in `mock-scenarios.ts` with `HttpStatus.*`; added `class-validator` DTO test covering `PlanRevenueQueryDto` (`forbidNonWhitelisted`).
