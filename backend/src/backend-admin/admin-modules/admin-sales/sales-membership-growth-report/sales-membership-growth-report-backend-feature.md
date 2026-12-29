---
role: admin
domain: admin-sales
submodule: sales-membership-growth-report
status: verified
version: 1.0.0
owned_routes:
  - GET /api/v1/admin/reports/members
  - GET /api/v1/admin/reports/members/branch-references
db_scope: TENANT_DB
core_slots: 3/7
migrations_added: 0
---

# `sales-membership-growth-report` — Backend Feature Specification

## 1. Purpose & Ownership
Provides read-only branch-level membership growth analytics (`newMembers`, `renewals`, `exits`, `netGrowth`, `activeMembers`) and the module-owned branch reference lookup (`{ items }`) for `frontend_admin/admin_sales/sales_membership_growth_report`.

## 2. Owned Route Matrix
- `GET /api/v1/admin/reports/members` — `TIER_3_COMPLEX_SYNC` (`500ms`), `idempotencyRequired: false`, `?from&to&branchId&format=json|rag`.
- `GET /api/v1/admin/reports/members/branch-references` — `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`, `?consumer?`.

## 3. Auth & RBAC
- Protected by host `JwtAuthGuard` + `RolesGuard(UserRole.ADMIN)`.
- `@CurrentUser()` checked for presence -> `MemGrowthUnauthenticatedException` (`401`, `MEM_GROWTH_REPORT.AUTH.UNAUTHENTICATED`).
- Tenant authority strictly derived from `TenantContextService.getGymId()`; never accepted from query/body.

## 4. Database & Tables Read (`TENANT_DB`)
- `tenant_settings` (`business_timezone`, fallback `Asia/Kolkata`)
- `branches` (`id`, `name`, `code`, `gym_id`, `deleted_at`)
- `members` (`branch_id`, `status`, `created_at`, `deleted_at`)
- `member_subscriptions` (`branch_id`, `member_id`, `status`, `start_date`, `created_at`, `updated_at`, `deleted_at`)

## 5. Business Logic & Metric Definitions
- **Date window:** Strict ISO `YYYY-MM-DD`, `from <= to`, max `366` days (`buildMemGrowthDateWindow`).
- **`newMembers`:** Non-deleted `members` whose `(created_at AT TIME ZONE tz)::date` lies in `[from, to]`.
- **`renewals`:** Non-cancelled `member_subscriptions` starting in `[from, to]` where an earlier non-cancelled subscription exists for the same `(gym_id, member_id)` (`prev.start_date < ms.start_date` or same-day earlier `created_at`).
- **`exits`:** `CANCELLED` `member_subscriptions` whose `(updated_at AT TIME ZONE tz)::date` lies in `[from, to]`.
- **`netGrowth`:** `newMembers - exits` (may be negative when exits exceed new signups).
- **`activeMembers`:** Current count of non-deleted `members` with `status = 'ACTIVE'::"members_status_enum"`.

## 6. Branch Filter Semantics
- Omitting `branchId` or passing `'all'` returns every active (non-deleted) branch of the authenticated gym.
- Passing a UUIDv4 validates ownership via `existsBranch(gymId, branchId)`; unknown or cross-tenant UUID returns `404 MEM_GROWTH_REPORT.BRANCH.NOT_FOUND`.

## 7. Caching Strategy
- Redis key namespace `admin_sales_membership_growth_report`, scoped by `gymId` and `${branchId ?? 'ALL'}:${from}:${to}`, TTL `45s`.
- Read-only module: zero write invalidation hooks needed.
- On Redis disabled/bypass (`BYPASS`), transparently queries `TENANT_DB`.

## 8. RAG Projection (`?format=rag`)
- Local mapper `formatMemGrowthAsRag()` emits `text/markdown; charset=utf-8` summary lines per branch with zero PII.

## 9. Withheld Endpoints
- `/admin/reports/export` binary export is intentionally NOT mounted here; routed via `FCR-153` to async `POST /api/v1/admin/data-export/requests` (Rule 110).

## 10. Core Infrastructure Slots (`3/7`)
- `TenantContextService`
- `TenantDataSourceManagerService`
- `RedisCacheService`

## 11. Query Timeout & Resource Safety
- Every DB call uses an explicit `QueryRunner`, executes `SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`, and resets timeout + releases runner in `finally`.

## 12. Error Handling & `HttpStatus` Compliance
- Typed exceptions in `membership-growth-report-exceptions/` use `HttpStatus` enum exclusively (Gate 7).
- Unexpected repository errors are logged with `requestId`, `gymId`, and error name only (no PII/SQL dumps) and rethrown as `MemGrowthQueryFailedException`.

## 13. DTO Validation
- `MemGrowthReportQueryDto`: strict `YYYY-MM-DD`, optional UUIDv4 or `'all'` `branchId`, optional `format` in `['json', 'rag']`.
- `MemGrowthBranchRefQueryDto`: optional `consumer` (`maxLength(40)`).

## 14. Response Envelopes
- Report: `{ success: true, message, data: { membershipGrowth: MembershipGrowthRowView[] }, requestId }`.
- Branch references: `{ success: true, message, data: { items: MemGrowthBranchRefView[] }, requestId }`.

## 15. Security & Privacy
- Zero PII exposed (counts and branch labels/codes only).
- Parameterized SQL exclusively (`$1..$5`), zero string interpolation of user input.
- `Cache-Control: no-store` header on both endpoints.

## 16. Rate Limiting & SLA
- `@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)` on both endpoints.
- Registered in `backend/src/core/config/endpoint-sla.registry.ts`.

## 17. Localization (EN / HI)
- Nested locale JSONs under `membership-growth-report-locales/{en,hi}/` with real Devanagari Hindi in `hi/`.

## 18. Standalone Contract & Mock Catalog
- `contracts/required-core-contracts.json` + type-only `contracts/core-contracts.stub.ts`.
- 8-state deterministic catalog in `membership-growth-report-tests/fixtures/admin-sales-membership-growth-report-mock-scenarios.ts`.

## 19. Unit Tests & Disposable Seed
- `membership-growth-report-tests/harness/sales-membership-growth-report.harness.ts` (3-slot DI harness).
- `membership-growth-report-tests/harness/sales-membership-growth-report.seed.ts` (repeat-safe seed).
- `membership-growth-report-tests/unit/admin-sales-membership-growth-report.{service,contract}.spec.ts`.

## 20. Verification Matrix
- `PROD_TS_COUNT=12`, hygiene `rel=0 any=0 log=0 sib=0 rawStatus=0 over400=0`.
- `type-check` (`tc=0`), `eslint` (`el=0` after fixing 2 `import/order` lines in unit specs), `build` (`bd=0`), `jest` (`2/2` suites, `10/10` tests), `test:sql-parity` (`102` migrations / `101` entity files / `97` tables), `test:encoding` (`2708` clean UTF-8 files without BOM), `locales:merge` (`138/138` EN & HI).
- Disposable PG (`pg-verify-membership-growth-report.js`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `ROWS=2`, `Andheri East:new=1,ren=1,exit=1,net=0,act=1`, `Bandra West:new=1,ren=0,exit=0,net=1,act=1`, `FILTERED_A=1`, `OTHER_GYM=0`, `REFS=2`, `OTHER_REFS=0`, `EXISTS_A=true`, `EXISTS_CROSS=false`, `PG_VERIFY_MEM_GROWTH_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- `FRONTEND_CLEAN=True`. Zero Selenium/E2E/API testing per user rule.

## 21. Frontend Change Requests
- `FCR-152` (P0): Add `/api/v1` prefix to `membership` & `branchReference`.
- `FCR-153` (P2): Route export to async `POST /api/v1/admin/data-export/requests`.
- `FCR-154` (P2): Optional `?format=rag` & RFC UUIDv4 `branchId` handling.

## 22. Known Deferred / Environment Limits
- Local Redis `6379` is down in dev (`REDIS_ENABLED=false`); cache HIT/MISS verified via unit mocks.
- Live `backend-auth` JWT HTTP roundtrip deferred to host integration.

## Unit 37 Combined Verification (2026-12-29)
- Added defensive IANA timezone validation fallback (`Asia/Kolkata`) in `buildMemGrowthDateWindow`.
- Added `forbidNonWhitelisted` (`gymId` spoof) & invalid-timezone assertions in `admin-sales-membership-growth-report.contract.spec.ts`.
