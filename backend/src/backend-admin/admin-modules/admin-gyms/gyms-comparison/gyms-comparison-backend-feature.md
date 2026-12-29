---
feature: "gyms-comparison"
owner_role: "admin"
owner_domain: "admin-gyms"
module_version: 1
api_version: "v1"
route_count: 1
read_only: true
core_infra_slots: "3/7"
emitted_events: []
consumed_events: []
owned_tables: []
last_verified_date: "2026-12-29"
documentation_status: "current"
---

# Admin Gyms Comparison — Backend Feature Specification

## 1. Scope and Non-Scope
Owns strictly `GET /api/v1/admin/gyms/comparison` under `AdminGymsModule` (`3/3` final domain leaf). Out of scope: branch directory CRUD/detail (`gyms-branches-directory`), health alerts (`gyms-health-alerts-monitoring`), equipment inventory management (no table in `TENANT_DB`).

## 2. Owned Endpoint Inventory
- `GET /api/v1/admin/gyms/comparison` (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`, `?range&startDate&endDate&search&format=json|rag`).

## 3. Navigation & Ownership Mapping
1:1 autonomous backend counterpart for `frontend/src/app/frontend_admin/admin_gyms/gyms_comparison`.

## 4. API Request & Response Contract
See `gyms-comparison-backend-contract.md`. Returns `ApiSuccess<ComparisonBranchView[]>` preserving all FE schema fields plus `revenueMinor`, `expensesMinor`, `approvedExpensesMinor`, `paidPayrollMinor`, `netProfit`, `netProfitMinor`, and `equipmentCountAvailable: false`.

## 5. Authentication & Authorization
`@Roles(UserRole.ADMIN)` + explicit actor check throwing `GymsComparisonUnauthenticatedException` (`401`).

## 6. Multi-Tenancy & Branch Isolation
Reads `TenantContextService.getGymId()` only. All `branches` and `LEFT JOIN LATERAL` subqueries scope strictly by `gym_id` and `b."currency"`.

## 7. Database Ownership & Read-Only Tables
Zero owned migrations/entities. Reads `TENANT_DB.{tenant_settings,branches,payments,payment_refunds,expenses,payrolls,members,branch_staff,staff,attendance_records}`.

## 8. Rule 118 Financial Accuracy & P&L Parity
- Gross revenue: settled `payments` (`PAID`, `COMPLETED`, `SETTLED`) minus finalized `payment_refunds` (`PROCESSED`, `DISBURSED`).
- Expenses: **`expenses.status = 'APPROVED'`** ONLY + `payrolls.paid_minor`.
- Zero silent currency mixing (`p."currency" = b."currency"`, `r."currency" = b."currency"`, `e."currency" = b."currency"`, `pr."currency" = b."currency"`).

## 9. Timezone & Date Range Boundaries
Reads `tenant_settings.business_timezone` for preset window resolution (`this_month`, `last_month`, `last_3_months`, `this_year`, `custom <=366d`), and applies each branch's `b."timezone"` for timestamp & live occupancy filtering.

## 10. Caching Strategy
Redis versioned cache (`admin_gyms_comparison`, `TTL=45s`), scoped by `gymId`, `range`, `startDate`, `endDate`, `search|ALL`.

## 11. RAG Projection
Local `comparison-mappers/admin-gyms-comparison-rag.mapper.ts` renders token-optimized Markdown with `Content-Type: text/markdown; charset=utf-8` when `?format=rag`.

## 12. Validation & Error Codes
`GymsComparisonQueryDto` (`class-validator` + `class-transformer`). Stable codes: `GYMS_COMPARISON.AUTH.UNAUTHENTICATED` (`401`), `GYMS_COMPARISON.RANGE.INVALID` (`400`), `GYMS_COMPARISON.QUERY.FAILED` (`500`). Zero raw SQL/stack leaks.

## 13. Security & PII Rules
Returns branch-level aggregates only (zero member/staff PII). Parameterized SQL only. `SET/RESET statement_timeout` enforced with `finally` QueryRunner release.

## 14. SLA Registry Entry
Registered in `backend/src/core/config/endpoint-sla.registry.ts` as `TIER_3_COMPLEX_SYNC` (`500ms`, `idempotencyRequired: false`).

## 15. Concurrency & Idempotency
Read-only `GET` endpoint; Rule 103 forbids requiring `Idempotency-Key`.

## 16. Events & Outbox
Zero mutations, zero emitted/consumed events (`emittedEvents: []`).

## 17. Internationalization (EN/HI)
1:1 nested EN/HI locale parity in `comparison-locales/{en,hi}/admin-gyms-comparison-{messages,errors}.json`.

## 18. Repository Design
Single focused `admin-gyms-comparison-read.repository.ts` with 2 queries (`getTenantTimezone` + fan-out-free `LEFT JOIN LATERAL` `fetchComparisonBranches`), zero N+1.

## 19. Core Dependency Budget
Uses `3/7` approved core slots: `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 20. Verification Evidence
- `PROD_TS_COUNT=12`, `HYGIENE_SIBLING=0`, `CONSOLE=0`, `ANY=0`, `RAW_HTTP=0`, `BAD_EXP_FILTER=0`, `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `9/9` tests), `sp=0` (`102/101/97`), `en=0` (`2584` UTF-8 files), `lm=0` (`130/130` EN/HI locales).
- Disposable PG (`pg=0`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `COUNT=2`, `SEARCH_BETA=1`, `A_STATUS=ACTIVE`, `A_REV=130000`, `A_EXP=65000`, `A_PAY=25000`, `A_NET=65000`, `A_MEM=1`, `A_STAFF=1`, `A_OCC=1/120`, `A_EQUIP=0:false`, `B_STATUS=INACTIVE`, `PG_VERIFY_GYMS_COMPARISON_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- Local Redis `6379` unavailable (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip deferred (zero Selenium/E2E/API testing per user instruction).

## 21. Known Frontend Contract Deltas
Logged as `FCR-139`..`FCR-142` in `backend/FRONTEND_CHANGE_REQUIRED.md`.

## 22. Rollback & Maintenance
Revert `gyms-comparison/` folder, `AdminGymsModule` mount, and `endpoint-sla.registry.ts` entry; no DB schema rollback required (`0` owned migrations).

- `2026-12-29` — Unit 29 parity audit: added `class-validator` DTO test covering `GymsComparisonQueryDto` (`range`, `startDate`, `format`, `forbidNonWhitelisted`).
