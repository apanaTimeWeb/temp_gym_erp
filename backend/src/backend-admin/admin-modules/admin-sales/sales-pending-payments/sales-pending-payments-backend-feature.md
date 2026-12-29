---
role: admin
domain: admin-sales
submodule: sales-pending-payments
status: verified
version: 1.0.0
owned_routes:
  - GET /api/v1/admin/sales/pending-payments
db_scope: TENANT_DB
core_slots: 3/7
migrations_added: 0
---

# `sales-pending-payments` — Backend Feature Specification

## 1. Purpose & Ownership
Provides paginated, PII-masked pending subscription dues (`due_minor > 0`, non-cancelled) with deterministic `daysOverdue` and `OVERDUE | PENDING` status for `frontend_admin/admin_sales/sales_pending_payments`.

## 2. Owned Route Matrix
- `GET /api/v1/admin/sales/pending-payments` — `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`, `?page&limit&branchId&range&startDate&endDate&search&format=json|rag`.

## 3. Auth & RBAC
- Protected by host `JwtAuthGuard` + `RolesGuard(UserRole.ADMIN)`.
- Explicit actor check -> `SalesPendingUnauthenticatedException` (`401`, `SALES_PENDING.AUTH.UNAUTHENTICATED`).
- Tenant authority strictly from `TenantContextService.getGymId()`.

## 4. Database & Tables Read (`TENANT_DB`)
- `tenant_settings` (`business_timezone`, fallback `Asia/Kolkata`)
- `branches` (`id`, `name`, `gym_id`, `deleted_at`)
- `membership_plans` (`id`, `name`)
- `members` (`id`, `full_name`, `email`, `phone`, `gender`, `photo_url`, `joined_date`)
- `member_subscriptions` (`due_minor > 0`, `status <> 'CANCELLED'`, `paid_minor`, `currency`, `start_date`, `end_date`, `created_at`)

## 5. Overdue & Status Semantics
- `daysOverdue = GREATEST(0, (todayInTz - ms."end_date")::int)`.
- `status`: `'OVERDUE'` if `daysOverdue > 0`, else `'PENDING'`.
- Ordered by `daysOverdue DESC, due_minor DESC, id ASC`.

## 6. PII Masking (Rule 35)
- `email` masked (`a***@domain`), `phone` masked (`••••••3210`) on both JSON and `?format=rag`.
- Outbound WhatsApp reminder dispatch must run server-side or via explicit authorized reveal (`FCR-165`).

## 7. BigInt Precision & Billing Cycle
- `paidAmountMinor` & `pendingAmountMinor` strings + safe integer mirrors + ISO-4217 `currencyCode`.
- `billingCycle` deterministically derived from `end_date - start_date`.

## 8. Pagination & Search
- Bounded `page` (`1..100000`), `limit` (`1..100`), returns `total` + `meta: PaginationMeta`.
- Escaped parameterized `ILIKE` search across member `full_name`, `email`, `phone`, and plan `name`.

## 9. Caching Strategy
- Redis namespace `admin_sales_pending_payments`, TTL `45s`.

## 10. RAG Projection (`?format=rag`)
- Local `formatSalesPendingAsRag()` emits PII-masked `text/markdown; charset=utf-8`.

## 11. Core Infrastructure Slots (`3/7`)
- `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 12. Query Timeout & Resource Safety
- Explicit `QueryRunner` with `SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`, reset + release in `finally`.

## 13. Error Handling & `HttpStatus` Compliance
- Typed exceptions in `pending-payments-exceptions/` use `HttpStatus` enums exclusively (Gate 7).

## 14. DTO Validation
- `SalesPendingQueryDto` validates `page`, `limit`, `branchId` (UUIDv4 or `'all'`), `range`, `startDate`, `endDate`, `search`, `format`.

## 15. Response Envelope
- `{ success: true, message, data: { members: SalesPendingItemView[], total, meta }, requestId }`.

## 16. Rate Limiting & SLA
- `@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)`; registered in `endpoint-sla.registry.ts`.

## 17. Localization (EN / HI)
- Nested EN/HI JSONs under `pending-payments-locales/{en,hi}/` with real Devanagari Hindi in `hi/`.

## 18. Standalone Contract & Mock Catalog
- `contracts/required-core-contracts.json`, type-only `contracts/core-contracts.stub.ts`, 8-state mock catalog.

## 19. Unit Tests & Disposable Seed
- 3-slot DI harness, repeat-safe seed, `service.spec.ts`, `contract.spec.ts`.

## 20. Verification Matrix
- `PROD_TS_COUNT=12`, hygiene `rel=0 any=0 log=0 sib=0 rawStatus=0 over400=0`.
- First-try clean sweep: `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `6/6` tests), `sp=0` (`102` migrations / `101` entity files / `97` tables), `en=0` (`2789` clean UTF-8 files without BOM), `lm=0` (`144/144` EN & HI).
- Disposable PG (`pg-verify-sales-pending-payments.js`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `TOTAL=2`, `M0=Ravi Verma:OVERDUE:due=180000:ovd=14:r***@test.local|••••••3210`, `M1=Sana Khan:PENDING:due=30000:ovd=0`, `BR_A=1`, `SEARCH_SANA=1`, `OTHER_GYM=0`, `EXISTS_A=true`, `EXISTS_CROSS=false`, `PG_VERIFY_SALES_PENDING_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- `FRONTEND_CLEAN=True`. Zero Selenium/E2E/API testing per user rule.

## 21. Frontend Change Requests
- `FCR-163` (P0): Add `/api/v1` prefix to `pendingPayments`.
- `FCR-164` (P1): Align `status` (`PENDING|OVERDUE`), `billingCycle`, `gender` to uppercase & consume `currencyCode`/`*Minor`/`meta`.
- `FCR-165` (P1): Move WhatsApp reminder dispatch server-side since list responses mask `phone` (`••••••3210`, Rule 35).
- `FCR-166` (P2): Replace non-UUID mock IDs (`m1`, `p1`, `b1`) with RFC UUIDv4 and document `?format=rag`.

## 22. Known Deferred / Environment Limits
- Local Redis `6379` down (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip host-deferred.

## Unit 41 Combined Verification (2026-12-29)
- Propagated validated `safeTz` into returned `SalesPendingWindow.timezone` so SQL `AT TIME ZONE $5` never receives an invalid IANA zone.
- Added `forbidNonWhitelisted` (`gymId` spoof) & invalid-timezone fallback assertions in `admin-sales-pending-payments.contract.spec.ts`.
