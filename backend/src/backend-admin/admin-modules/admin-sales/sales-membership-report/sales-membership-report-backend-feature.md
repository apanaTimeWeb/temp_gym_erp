---
role: admin
domain: admin-sales
submodule: sales-membership-report
status: verified
version: 1.0.0
owned_routes:
  - GET /api/v1/admin/sales/membership-report
db_scope: TENANT_DB
core_slots: 3/7
migrations_added: 0
---

# `sales-membership-report` — Backend Feature Specification

## 1. Purpose & Ownership
Provides read-only per-plan membership receivables, receipts, remaining dues, repeat-plan renewals, top referral source, top coupon code, and authoritative finalized refund totals for `frontend_admin/admin_sales/sales_membership_report`.

## 2. Owned Route Matrix
- `GET /api/v1/admin/sales/membership-report` — `TIER_3_COMPLEX_SYNC` (`500ms`), `idempotencyRequired: false`, `?branchId&range&startDate&endDate&search&format=json|rag`.

## 3. Auth & RBAC
- Protected by host `JwtAuthGuard` + `RolesGuard(UserRole.ADMIN)`.
- Explicit actor presence check -> `SalesMemReportUnauthenticatedException` (`401`, `SALES_MEM_REPORT.AUTH.UNAUTHENTICATED`).
- Tenant authority strictly from `TenantContextService.getGymId()`.

## 4. Database & Tables Read (`TENANT_DB`)
- `tenant_settings` (`business_timezone`, fallback `Asia/Kolkata`)
- `branches` (`gym_id`, `id`, `deleted_at` existence guard)
- `membership_plans` (`id`, `name`, `currency`)
- `member_subscriptions` (`plan_id`, `member_id`, `coupon_id`, `total_minor`, `paid_minor`, `due_minor`, `start_date`, `status`)
- `members` (`referral_source`)
- `coupons` (`code`)
- `payment_refunds` (`amount_minor`, `currency`, `status IN ('PROCESSED','DISBURSED')`, `processed_at`)

## 5. Metric Formulas & BigInt Precision
- Per-plan `receivableMinor = SUM(total_minor)`, `receivedMinor = SUM(paid_minor)`, `remainingMinor = SUM(due_minor)`.
- `renewalCount`: non-cancelled subscriptions in `[startDate, endDate]` where an earlier non-cancelled subscription exists for the same `(gym_id, member_id, plan_id)`.
- Per-plan `refund`: attributed via `COALESCE(payments.plan_id, member_subscriptions.plan_id) = mp.id` (`refundAttributed: true`). Any orphan refund without plan link is tracked in `totals.unattributedRefundsMinor`, setting `refundAttributedByPlan = (unattributedRefunds === 0n)`.
- `totals.refundsMinor`: exact finalized `payment_refunds` (`PROCESSED`, `DISBURSED`) in window.
- `totals.revenueMinor = max(0n, totalReceivedMinor - refundsMinor)` computed strictly in `BigInt`.

## 6. Date Presets & Custom Range
- Supports `'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'monthly' | 'yearly' | 'custom'` resolved in tenant `business_timezone`.
- `custom` requires valid ISO `startDate <= endDate` and span `<= 366` days.

## 7. Search & Branch Filter Semantics
- Optional `branchId`: `'all'` or omitted queries all branches; UUIDv4 verified via `existsBranch(gymId, branchId)` (`404` otherwise).
- Optional `search`: server-side `ILIKE` on `membership_plans.name` with `\`, `%`, `_` escaped.

## 8. Caching Strategy
- Redis namespace `admin_sales_membership_report`, scoped by `gymId` + `branchId + range + startDate + endDate + search`, TTL `45s`.

## 9. RAG Projection (`?format=rag`)
- Dedicated local `formatSalesMemReportAsRag()` emits `text/markdown; charset=utf-8` summary with zero PII.

## 10. Core Infrastructure Slots (`3/7`)
- `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 11. Query Timeout & Resource Safety
- Explicit `QueryRunner` with `SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`, reset + release in `finally`.

## 12. Error Handling & `HttpStatus` Compliance
- Typed exceptions in `membership-report-exceptions/` use `HttpStatus` enums exclusively (Gate 7).

## 13. DTO Validation
- `SalesMemReportQueryDto` validates `branchId` (UUIDv4 or `'all'`), `range`, `startDate`, `endDate`, `search` (`maxLength(120)`), and `format`.

## 14. Response Envelope
- `{ success: true, message, data: { report: SalesMemReportItemView[], totals: SalesMemReportTotalsView }, requestId }`.

## 15. Security & Privacy
- Zero PII exposed; parameterized SQL (`$1..$6`) exclusively; `Cache-Control: no-store`.

## 16. Rate Limiting & SLA
- `@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)`; registered in `endpoint-sla.registry.ts`.

## 17. Localization (EN / HI)
- Nested EN/HI JSONs under `membership-report-locales/{en,hi}/` with real Devanagari Hindi in `hi/`.

## 18. Standalone Contract & Mock Catalog
- `contracts/required-core-contracts.json`, type-only `contracts/core-contracts.stub.ts`, 8-state mock catalog.

## 19. Unit Tests & Disposable Seed
- 3-slot DI harness, repeat-safe seed, `service.spec.ts`, `contract.spec.ts`.

## 20. Verification Matrix
- `PROD_TS_COUNT=12`, hygiene `rel=0 any=0 log=0 sib=0 rawStatus=0 over400=0`.
- First-try clean sweep: `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `9/9` tests), `sp=0` (`102` migrations / `101` entity files / `97` tables), `en=0` (`2735` clean UTF-8 files without BOM), `lm=0` (`140/140` EN & HI).
- Disposable PG (`pg-verify-sales-membership-report.js`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `PLANS=2`, `Gold Annual:rec=200000,got=150000,rem=50000,ren=1,ref=INSTAGRAM,cpn=GOLD10,attr=false`, `Silver Monthly:rec=50000,got=50000`, `TOT=act=2,rec=250000,got=200000,rem=50000,refunds=20000,rev=180000`, `SEARCH_GOLD=1`, `BR_A=1`, `OTHER_GYM=0`, `EXISTS_A=true`, `EXISTS_CROSS=false`, `PG_VERIFY_SALES_MEM_REPORT_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- `FRONTEND_CLEAN=True`. Zero Selenium/E2E/API testing per user rule.

## 21. Frontend Change Requests
- `FCR-155` (P0): Add `/api/v1` prefix to `membershipReport`.
- `FCR-156` (P1): Consume `currencyCode` + `*Minor` strings so currency formatter stops failing closed.
- `FCR-157` (P1): Handle `refundAttributed: false` / `refundAttributedByPlan: false` honestly until `payments` FK exists.
- `FCR-158` (P2): Document UUIDv4 `branchId` (`'all'` allowed) and optional `?format=rag`.

## 22. Known Deferred / Environment Limits
- Local Redis `6379` down (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip host-deferred.

## Unit 38 Combined Verification (2026-12-29)
- Unified `resolveSafeTimezone()` across `custom` and preset date windows in `admin-sales-membership-report.domain.ts`.
- Updated §5 (refund attribution via `payments.plan_id`/`member_subscriptions.plan_id`) and §15 (`$1..$6`) to match live repository SQL.
- Added `forbidNonWhitelisted` (`gymId` spoof) & custom-range invalid-timezone tests in `contract.spec.ts`.
