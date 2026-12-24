---
feature: "reports-cross-domain-overview"
owner_role: "admin"
owner_domain: "admin-reports"
module_version: 1
api_version: "v1"
route_count: 1
read_only: true
core_infra_slots: "3/7"
emitted_events: []
consumed_events: []
owned_tables: []
last_verified_date: "2026-12-24"
documentation_status: "current"
---

# Admin Reports Cross-Domain Overview — Backend Feature Specification

## 1. Scope and Non-Scope
Executive read-only cross-domain overview combining monthly collections, Rule 118 P&L parity, check-in utilization, modal peak window, growth trends, and branch benchmarks. Detailed domain reports stay in their owning leaves.

## 2. Owned Endpoint Inventory
- `GET /api/v1/admin/reports/cross-domain/overview` (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`, `?months=1..12&branchId&format=json|rag`).

## 3. Navigation & Ownership Mapping
1:1 autonomous backend counterpart for `frontend/src/app/frontend_admin/admin_reports/reports_cross_domain_overview`.

## 4. API Request & Response Contract
See `reports-cross-domain-overview-backend-contract.md`. Matches FE `adminReportsCrossDomainOverviewSchema` (`summary`, `monthlyTrends`, `branchBenchmarks`) 1:1.

## 5. Authentication & Authorization
`@Roles(UserRole.ADMIN)` + explicit actor check throwing `CrossDomainUnauthenticatedException` (`401`).

## 6. Multi-Tenancy & Branch Isolation
Reads `TenantContextService.getGymId()` only. `branchId='all'` or omitted aggregates all gym branches; foreign/missing UUID returns `404 REPORTS_OVERVIEW.BRANCH.NOT_FOUND`.

## 7. Database Ownership & Read-Only Tables
Zero owned migrations/entities. Reads `TENANT_DB.{tenant_settings,branches,payments,payment_refunds,expenses,payrolls,members,member_subscriptions,attendance_records}`.

## 8. Rule 118 Financial Accuracy & Operational Metrics
- Revenue: settled `payments` (`PAID`, `COMPLETED`, `SETTLED`) − finalized `payment_refunds` (`PROCESSED`, `DISBURSED`).
- Expenses: **`expenses.status = 'APPROVED'`** ONLY + `payrolls.paid_minor`.
- `peakWindowLabel`: modal member check-in hour (`HH:00-HH:00`) in tenant TZ, or `'N/A'` when zero check-ins.
- `networkHealthPercent`: active branches / total non-deleted branches * 100.

## 9. Timezone & Date Range Boundaries
Reads `tenant_settings.business_timezone` (fallback `Asia/Kolkata`); generates `1..12` monthly buckets (default `6`).

## 10. Caching Strategy
Redis cache (`admin_reports_cross_domain_overview`, `TTL=45s`), scoped by `gymId`, `branchId|ALL`, `months`, `startDate`, `endDate`.

## 11. RAG Projection
Local `admin-reports-cross-domain-overview-rag.mapper.ts` renders token-optimized Markdown (`Content-Type: text/markdown; charset=utf-8`).

## 12. Validation & Error Codes
`CrossDomainOverviewQueryDto` validates `months` (`1..12`), `branchId` (UUIDv4 or `'all'`), `format`. Stable codes: `REPORTS_OVERVIEW.{AUTH.UNAUTHENTICATED,BRANCH.NOT_FOUND,QUERY.FAILED}`.

## 13. Security & PII Rules
Returns aggregate KPIs and branch benchmarks only (zero PII). Parameterized SQL with `SET/RESET statement_timeout`.

## 14. SLA Registry Entry
Registered in `backend/src/core/config/endpoint-sla.registry.ts` as `TIER_3_COMPLEX_SYNC` (`500ms`, `idempotencyRequired: false`).

## 15. Concurrency & Idempotency
Read-only `GET` endpoint; Rule 103 forbids requiring `Idempotency-Key`.

## 16. Events & Outbox
Zero mutations, zero emitted/consumed events (`emittedEvents: []`).

## 17. Internationalization (EN/HI)
1:1 nested EN/HI locale parity in `cross-domain-overview-locales/{en,hi}/admin-reports-cross-domain-overview-{messages,errors}.json`.

## 18. Repository Design
Single clean `admin-reports-cross-domain-overview-read.repository.ts` (4 focused methods: `getTenantTimezone`, `existsBranch`, `fetchExecutiveSnapshot`, `fetchMonthlyTrends`, `fetchBranchBenchmarks`).

## 19. Core Dependency Budget
Uses `3/7` approved core slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 20. Verification Evidence
- `PROD_TS_COUNT=12`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`, `BAD_EXP_FILTER=0`, `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `9/9` tests), `sp=0` (`102/101/97`), `en=0` (`2681` UTF-8 files), `lm=0` (`136/136` EN/HI locales).
- Disposable PG (`pg=0`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `CUR=INR`, `COLL=100000`, `MEM=1`, `NET_NEW=1`, `CHECKIN_PCT=50`, `PEAK=18:00-19:00`, `HEALTH=50`, `OP_FAC=1`, `TRENDS=6`, `LAST_REV=100000`, `LAST_EXP=50000`, `LAST_PROF=50000`, `BR_CNT=2`, `TOP_MARGIN=50`, `TOP_OCC=1`, `PG_VERIFY_CROSS_DOMAIN_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- Local Redis `6379` unavailable (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip deferred (zero Selenium/E2E/API testing per user instruction).

## 21. Known Frontend Contract Deltas
Logged as `FCR-150`..`FCR-151` in `backend/FRONTEND_CHANGE_REQUIRED.md`.

## 22. Rollback & Maintenance
Revert `admin-reports/`, `BackendAdminModule` mount, and `endpoint-sla.registry.ts` entry; zero DB migrations to revert.
