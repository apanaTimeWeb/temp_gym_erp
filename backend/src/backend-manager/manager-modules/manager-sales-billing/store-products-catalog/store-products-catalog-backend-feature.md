---
role: manager
domain: manager-sales-billing
submodule: store-products-catalog
api_base: /api/v1/manager/store
owned_table: TENANT_DB.store_products
exec_ts_files: 21
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Store Products Catalog — Backend Feature Spec (22 Sections)

## 1. Purpose & Business Context
Manages branch retail store product SKUs, stock levels, pricing in integer minor units, and live store summary KPIs strictly scoped to the manager's verified `gymId` and `branchId` on `TENANT_DB`.

## 2. 1:1 Frontend Contract Pairing
Mirrors `frontend_manager/manager_sales_billing/store_products_catalog/` at `/api/v1/manager/store` (zero prefix drift).

## 3. Architecture & 4-Tier Tree
Follows `src/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/` (`kebab-case`, depth = 1, prefixed folders, zero barrels, `EXEC_TS_COUNT=21`).

## 4. Database Placement & Single Table Ownership (Rule 39A)
Owns `TENANT_DB.store_products` exclusively via `StoreProductEntity` and migrations `1766480100000`, `1766482440000`, `1766482920000`. Authorized read-only same-DB aggregate on `TENANT_DB.store_orders` (`status = 'PAID'`) for `/summary`.

## 5. Multi-Tenancy & Isolation
Physical DB-per-tenant via `TenantDataSourceManagerService` + logical `gym_id` + `branch_id` + `deleted_at IS NULL` predicates derived exclusively from verified JWT/`TenantContext`.

## 6. Endpoint Inventory
- `GET /api/v1/manager/store/summary` (`?format=json|rag`)
- `GET /api/v1/manager/store/products` (`search`, `category`, `stock`, `sortBy`, `sortOrder`, `page`, `limit`, `format`)
- `GET /api/v1/manager/store/products/:id` (`?format=json|rag`)
- `POST /api/v1/manager/store/products` (`Idempotency-Key` required, `201`)
- `PATCH /api/v1/manager/store/products/:id` (`Idempotency-Key` required, `200`)
- `DELETE /api/v1/manager/store/products/:id` (`Idempotency-Key` required, `200`)

## 7. Authentication & RBAC
Centralized JWT guard + `@Roles(UserRole.MANAGER)`. Missing actor returns `401 STORE.AUTH.UNAUTHENTICATED`.

## 8. Input Validation & Mass-Assignment Protection
DTOs enforce `class-validator` + `class-transformer` (`trim`, integer minor units, HTTPS image URL check, ISO-4217 currency regex, allowlisted sort fields) under global `ValidationPipe`.

## 9. Response Envelope & Error Taxonomy
Host `ResponseInterceptor` wraps JSON in canonical `ApiResponse<T>`. Typed exceptions map `400`, `401`, `404`, `409`, and `500` with stable `STORE.*` codes and zero SQL/stack leakage.

## 10. Four-Way Enum Parity (Rule 95)
- `stock` filter: `IN_STOCK`, `OUT_OF_STOCK`, `LOW_STOCK` (`ALL` = unfiltered).
- `sortBy`: allowlisted `name`, `price`, `stock`, `createdAt`.
- `store_orders.status`: `'PAID'::store_orders_status_enum` (settled revenue only — Rule 118).

## 11. Money, Currency & Precision (Rule 109)
`price_minor` and `cost_price_minor` store non-negative integers + ISO-4217 uppercase `currency` (`'INR'` default). Wire emits `price`, `costPrice`, `totalRevenue`, and `currency`.

## 12. Business Invariants & Lifecycle Transitions
- Duplicate active SKU per branch blocked by partial unique index `UQ_store_prod_br_sku_active` (`409`).
- Omitted SKU on create receives unique uppercase `SKU-{UUID8}` identifier.
- Low-stock list includes active products with `stock_qty <= reorder_threshold`.
- Image URL must use `https://` scheme (`400`).

## 13. Concurrency, Transactions & Idempotency (Rule 103)
`UnitOfWorkService` wraps writes, `events_outbox`, and `audit_logs` atomically. `IdempotencyService` enforces UUIDv4 `Idempotency-Key` across `POST`, `PATCH`, and `DELETE`.

## 14. Events & Audit Logging
Emits `STORE.PRODUCT.CREATED`, `STORE.PRODUCT.UPDATED`, and `STORE.PRODUCT.DELETED` to `events_outbox` and writes redacted entries to `audit_logs` (`entityType = 'store_product'`).

## 15. Caching & Invalidation (Rule 106)
Branch-scoped Redis list-version key bumped strictly inside `session.onAfterCommit(...)`.

## 16. Background Jobs & External Integrations
None owned. No external HTTP adapters, webhooks, or BullMQ jobs.

## 17. Rule 0I & Rule 75 Compliance
21 executable TS source files (single cohesive catalog lifecycle, below `>25` mandatory split). All files strictly within Rule 75 line limits.

## 18. Internationalization (Rule 107)
Co-located `store-products-catalog-locales/{en,hi}/manager-store-products-catalog-{errors,messages}.json`. Stable error codes are never translated.

## 19. Universal RAG Projection (Rule 117)
All 3 `GET` routes support `?format=rag` via local `manager-store-products-catalog-rag.mapper.ts`.

## 20. Migrations & Rollback
- Initial: `1766480100000-ManagerStoreProducts-CreateProductsTable.ts`
- Drift 1: `1766482440000-ManagerStoreProducts-AddCategoryColumn.ts`
- Forward: `1766482920000-ManagerStoreProducts-AddCatalogDetailColumns.ts` (`ADDITIVE / REVERSIBLE`)
Registered chronologically in `src/database/tenant-runtime-migrations.registry.ts` (`79` total).

## 21. Verification & Test Coverage
Unit + contract Jest suites + 8-state mock scenarios + standalone harness/seed under `store-products-catalog-tests/`. Live PG/Redis execution is `DEFERRED_TO_HOST_RUNTIME`.

## 22. Known Gaps & Open Notes
- Live disposable PostgreSQL migration execution (`1766482920000`), `information_schema` diff, and PG/Redis concurrency race tests remain `DEFERRED_TO_HOST_RUNTIME`.
- Sibling submodules (`store-order-management/`, `store-point-of-sale/`, `sales-overview/`) are intentionally untouched.
