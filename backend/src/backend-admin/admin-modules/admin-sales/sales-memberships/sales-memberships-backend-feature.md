---
role: admin
domain: admin-sales
submodule: sales-memberships
status: verified
version: 1.0.0
owned_routes:
  - GET /api/v1/admin/sales/all-memberships
db_scope: TENANT_DB
core_slots: 3/7
migrations_added: 0
---

# `sales-memberships` — Backend Feature Specification

## 1. Purpose & Ownership
Provides paginated, expiry-classified, PII-masked membership directory and KPI count queries for `frontend_admin/admin_sales/sales_memberships`.

## 2. Owned Route Matrix
- `GET /api/v1/admin/sales/all-memberships` — `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`, `?page&limit&branchId&range&startDate&endDate&membershipFilter&search&format=json|rag`.

## 3. Auth & RBAC
- Protected by host `JwtAuthGuard` + `RolesGuard(UserRole.ADMIN)`.
- Explicit actor check -> `SalesMembershipsUnauthenticatedException` (`401`, `SALES_MEMBERSHIPS.AUTH.UNAUTHENTICATED`).
- Tenant authority strictly from `TenantContextService.getGymId()`.

## 4. Database & Tables Read (`TENANT_DB`)
- `tenant_settings` (`business_timezone`, fallback `Asia/Kolkata`)
- `branches` (`id`, `name`, `gym_id`, `deleted_at`)
- `membership_plans` (`id`, `name`, `tier`)
- `members` (`id`, `full_name`, `email`, `phone`, `gender`, `photo_url`, `joined_date`)
- `member_subscriptions` (`id`, `member_id`, `branch_id`, `plan_id`, `currency`, `status`, `start_date`, `end_date`, `paid_minor`, `due_minor`, `created_at`)

## 5. Expiry Classification Semantics
- `daysLeft = (ms."end_date" - todayInTz)` computed directly in PostgreSQL.
- `active`: `status = 'ACTIVE'` AND `daysLeft > 30`.
- `expiring_soon`: `status = 'ACTIVE'` AND `daysLeft BETWEEN 1 AND 30`.
- `expired`: `status = 'EXPIRED'` OR (`status = 'ACTIVE'` AND `daysLeft <= 0`).
- Returned `status` promotes date-expired `ACTIVE` rows to `'EXPIRED'` (matching FE MSW contract).

## 6. PII Masking (Rule 35)
- `email` masked (`a***@domain`), `phone` masked (`••••••3210`) on both JSON and `?format=rag`.
- Raw `address`, `aadhaar_encrypted`, and `medical_history` are NEVER selected or returned.

## 7. BigInt Precision & Billing Cycle
- `paidAmountMinor` & `pendingAmountMinor` strings + safe integer mirrors + ISO-4217 `currencyCode`.
- `billingCycle` deterministically derived from `end_date - start_date` (`MONTHLY|QUARTERLY|SEMI_ANNUAL|ANNUAL|CUSTOM`).

## 8. Pagination & Search
- Bounded `page` (`1..100000`) and `limit` (`1..100`), returns `total` plus `meta: PaginationMeta`.
- Escaped parameterized `ILIKE` search across member `full_name`, `email`, `phone`, and plan `name`.

## 9. Caching Strategy
- Redis namespace `admin_sales_memberships`, scoped by `gymId`, `branchId`, `filter`, `range`, `startDate`, `endDate`, `page`, `limit`, `search`, TTL `45s`.

## 10. RAG Projection (`?format=rag`)
- Local `formatSalesMembershipsAsRag()` emits PII-masked `text/markdown; charset=utf-8`.

## 11. Core Infrastructure Slots (`3/7`)
- `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 12. Query Timeout & Resource Safety
- Explicit `QueryRunner` with `SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`, reset + release in `finally`.

## 13. Error Handling & `HttpStatus` Compliance
- Typed exceptions in `memberships-exceptions/` use `HttpStatus` enums exclusively (Gate 7).

## 14. DTO Validation
- `SalesMembershipsQueryDto` validates `page`, `limit`, `branchId` (UUIDv4 or `'all'`), `range`, `startDate`, `endDate`, `membershipFilter`, `search`, `format`.

## 15. Response Envelope
- `{ success: true, message, data: { members: SalesMembershipItemView[], total, meta }, requestId }`.

## 16. Rate Limiting & SLA
- `@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)`; registered in `endpoint-sla.registry.ts`.

## 17. Localization (EN / HI)
- Nested EN/HI JSONs under `memberships-locales/{en,hi}/` with real Devanagari Hindi in `hi/`.

## 18. Standalone Contract & Mock Catalog
- `contracts/required-core-contracts.json`, type-only `contracts/core-contracts.stub.ts`, 8-state mock catalog.

## 19. Unit Tests & Disposable Seed
- 3-slot DI harness, repeat-safe seed, `service.spec.ts`, `contract.spec.ts`.

## 20. Verification Matrix
- `PROD_TS_COUNT=12`, hygiene `rel=0 any=0 log=0 sib=0 rawStatus=0 over400=0`.
- Bug caught & fixed via disposable PG: `42P18: could not determine data type of parameter $5` when `membershipFilter='all'` -> added `AND $5::date IS NOT NULL` in `filterClause('all')`.
- Re-verified clean sweep: `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `6/6` tests), `sp=0` (`102` migrations / `101` entity files / `97` tables), `en=0` (`2762` clean UTF-8 files without BOM), `lm=0` (`142/142` EN & HI).
- Disposable PG (`pg-verify-sales-memberships.js`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `ALL=3`, `ACTIVE=1`, `EXP_SOON=1`, `EXPIRED=1`, `SEARCH_DIYA=1`, `OTHER_GYM=0`, `MASKED=k***@test.local|••••••3212|EXPIRED`, `EXISTS_A=true`, `EXISTS_CROSS=false`, `PG_VERIFY_SALES_MEMBERSHIPS_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- `FRONTEND_CLEAN=True`. Zero Selenium/E2E/API testing per user rule.

## 21. Frontend Change Requests
- `FCR-159` (P0): Add `/api/v1` prefix to `allMemberships`.
- `FCR-160` (P1): Align `status`, `billingCycle`, `gender`, `tier` to uppercase enums (Rule 95).
- `FCR-161` (P1): Consume `currencyCode`, `paidAmountMinor`, `pendingAmountMinor`, `meta`, and masked `email`/`phone` (Rules 35, 94, 109).
- `FCR-162` (P2): Replace non-UUID mock IDs (`m2`, `p2`, `b1`) with RFC UUIDv4 and document `?format=rag`.

## 22. Known Deferred / Environment Limits
- Local Redis `6379` down (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip host-deferred.

## Unit 39 Combined Verification (2026-12-29)
- Propagated validated `safeTz` into returned `SalesMembershipsWindow.timezone` so SQL `AT TIME ZONE $6` never receives an invalid IANA zone.
- Added `forbidNonWhitelisted` (`gymId` spoof) & invalid-timezone fallback assertions in `admin-sales-memberships.contract.spec.ts`.
