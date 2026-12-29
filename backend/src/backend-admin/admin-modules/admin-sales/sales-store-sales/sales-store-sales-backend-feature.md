---
role: admin
domain: admin-sales
submodule: sales-store-sales
status: verified
version: 1.0.0
owned_routes:
  - GET /api/v1/admin/sales/store-orders
  - GET /api/v1/admin/sales/store-summary
db_scope: TENANT_DB
core_slots: 3/7
migrations_added: 0
---

# `sales-store-sales` — Backend Feature Specification

## 1. Purpose & Ownership
Provides paginated retail store orders (with batched line items and masked customer phone) and `PAID`-only store sales summary with low-stock products (`stock_qty <= 10`) for `frontend_admin/admin_sales/sales_store_sales`.

## 2. Owned Route Matrix
- `GET /api/v1/admin/sales/store-orders` — `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`, `?page&limit&branchId&range&startDate&endDate&search&format=json|rag`.
- `GET /api/v1/admin/sales/store-summary` — `TIER_3_COMPLEX_SYNC` (`500ms`), `idempotencyRequired: false`, `?branchId&range&startDate&endDate&search&format=json|rag`.

## 3. Auth & RBAC
- Protected by host `JwtAuthGuard` + `RolesGuard(UserRole.ADMIN)`.
- Explicit actor check -> `SalesStoreUnauthenticatedException` (`401`, `SALES_STORE.AUTH.UNAUTHENTICATED`).
- Tenant authority strictly from `TenantContextService.getGymId()`.

## 4. Database & Tables Read (`TENANT_DB`)
- `tenant_settings` (`business_timezone`, fallback `Asia/Kolkata`)
- `branches` (`gym_id`, `id`, `deleted_at` existence guard)
- `members` (`phone` LEFT JOIN for masked `customerPhone`)
- `store_orders` (`id`, `order_number`, `branch_id`, `member_id`, `total_minor`, `currency`, `status`, `created_at`)
- `store_order_items` (`order_id`, `id`, `product_id`, `quantity`, `unit_price_minor`, `line_total_minor`)
- `store_products` (`id`, `sku`, `name`, `price_minor`, `currency`, `stock_qty`, `is_active`)

## 5. Schema Columns & Nullability
- `store_orders.method` and `store_products.category` are now selected directly from live `TENANT_DB` (nullable `method` falls back to `'UNSPECIFIED'` with `methodAvailable: false`; blank `category` falls back to `'GENERAL'`).
- Zero sibling DDL modifications (Rule 39A ownership belongs to `manager-sales-billing`).

## 6. Financial Integrity (Rule 118)
- Summary `totalRevenueMinor` and `totalOrders` include **ONLY `status = 'PAID'`** orders (`CANCELLED`/`REFUNDED`/`PENDING` excluded).
- `BigInt` `*Minor` strings + safe integer mirrors + ISO-4217 `currencyCode`.

## 7. Batched Line Items (Zero N+1)
- Single follow-up query `WHERE soi."order_id" = ANY($2::uuid[])` maps line items onto each order page in O(n).

## 8. PII Masking (Rule 35)
- `customerPhone` masked (`••••••3210`) when member row is linked; omitted when walk-in (`member_id IS NULL`).

## 9. Date Presets & Search
- 8 presets + `custom` (`<= 366` days) in tenant `business_timezone`.
- Escaped parameterized `ILIKE` search on `order_number`, `status`, and linked `store_products.name`.

## 10. Caching Strategy
- Redis namespace `admin_sales_store_sales`, TTL `45s`, separately keyed for `orders:*` and `summary:*`.

## 11. RAG Projection (`?format=rag`)
- Local `formatStoreOrdersAsRag()` and `formatStoreSummaryAsRag()` emit PII-masked `text/markdown; charset=utf-8`.

## 12. Core Infrastructure Slots (`3/7`)
- `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.

## 13. Query Timeout & Resource Safety
- Explicit `QueryRunner` with `SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`, reset + release in `finally`.

## 14. Error Handling & `HttpStatus` Compliance
- Typed exceptions in `store-sales-exceptions/` use `HttpStatus` enums exclusively (Gate 7).

## 15. DTO Validation
- `SalesStoreSummaryQueryDto` and `SalesStoreOrdersQueryDto` validate `page`, `limit`, `branchId` (UUIDv4 or `'all'`), `range`, `startDate`, `endDate`, `search`, `format`.

## 16. Rate Limiting & SLA
- `@RateLimitTier(RATE_LIMIT_TIERS.AUTHENTICATED_READ)`; both routes registered in `endpoint-sla.registry.ts`.

## 17. Localization (EN / HI)
- Nested EN/HI JSONs under `store-sales-locales/{en,hi}/` with real Devanagari Hindi in `hi/`.

## 18. Standalone Contract & Mock Catalog
- `contracts/required-core-contracts.json`, type-only `contracts/core-contracts.stub.ts`, 8-state mock catalog.

## 19. Unit Tests & Disposable Seed
- 3-slot DI harness, repeat-safe seed, `service.spec.ts`, `contract.spec.ts`.

## 20. Verification Matrix
- `PROD_TS_COUNT=12`, hygiene `rel=0 any=0 log=0 sib=0 rawStatus=0 over400=0`.
- First-try clean sweep: `tc=0`, `el=0`, `bd=0`, `jt=0` (`2/2` suites, `6/6` tests), `sp=0` (`102` migrations / `101` entity files / `97` tables), `en=0` (`2816` clean UTF-8 files without BOM), `lm=0` (`146/146` EN & HI).
- Disposable PG (`pg-verify-sales-store-sales.js`): `TENANT_MIGRATIONS_RUN=65`, `TZ=Asia/Kolkata`, `ORDERS=2`, `SEARCH_WHEY=1`, `PAID_ITEMS=2`, `PHONE=••••••3210`, `METHOD=UNSPECIFIED:false`, `SUM=prods=2,paidOrd=1,rev=299800,low=1`, `CAT=GENERAL:false`, `OTHER_GYM=0`, `EXISTS_A=true`, `EXISTS_CROSS=false`, `PG_VERIFY_SALES_STORE_OK=true`, `CLEANED_DISPOSABLE_DBS=true`.
- `FRONTEND_CLEAN=True` (FE Vitest URL lock preserved; gaps documented in `FCR-167..170`). Zero Selenium/E2E/API testing per user rule.

## 21. Frontend Change Requests
- `FCR-167` (P0): Add `/api/v1` prefix to `storeOrders` and `storeSummary`.
- `FCR-168` (P1): Align `status` uppercase (`PAID|PENDING|CANCELLED|REFUNDED`) and consume `currencyCode`/`*Minor`/`meta`.
- `FCR-169` (P1): Handle `methodAvailable: false` and `categoryAvailable: false` honestly until owned columns exist in `manager-sales-billing`.
- `FCR-170` (P2): Replace non-UUID mock IDs (`ord-1001`, `sp-1`, `b1`) with RFC UUIDv4 and document `?format=rag`.

## 22. Known Deferred / Environment Limits
- Local Redis `6379` down (`REDIS_ENABLED=false`); live `backend-auth` JWT HTTP roundtrip & FE coordinated edits deferred (`FCR-167..170`).

## Unit 42 Combined Verification (2026-12-29)
- Unified `resolveSafeTimezone()` across `custom` and preset windows in `admin-sales-store-sales.domain.ts`.
- Updated §5 to reflect live `store_orders.method` & `store_products.category` column reads.
- Added `forbidNonWhitelisted` (`gymId` spoof) & custom-range invalid-timezone tests in `contract.spec.ts`.
