---
role: manager
domain: manager-sales-billing
submodule: store-order-management
api_base: /api/v1/manager/store/orders
owned_tables: [TENANT_DB.store_orders, TENANT_DB.store_order_items]
exec_ts_files: 18
status: SOURCE_COMPLETE_LOCAL_TREE_VERIFIED
---

# Manager Store Order Management — Backend Feature Spec (22 Sections)

## 1. Purpose & Business Context
Provides strictly read-only branch store order history, multi-filter search, date-range queries, line-item detail views, and RAG projections. Order creation belongs exclusively to sibling `store-point-of-sale/`.

## 2. 1:1 Frontend Contract Pairing
Mirrors `frontend_manager/manager_sales_billing/store_order_management/` at `/api/v1/manager/store/orders` (zero prefix drift).

## 3. Architecture & 4-Tier Tree
Follows `src/backend-manager/manager-modules/manager-sales-billing/store-order-management/` (`kebab-case`, depth = 1, prefixed folders, zero barrels, `EXEC_TS_COUNT=18`).

## 4. Database Placement & Single Table Ownership (Rule 39A)
Owns `TENANT_DB.store_orders` and `TENANT_DB.store_order_items` via `StoreOrderEntity` + `StoreOrderItemEntity` and migrations `1766480160000`, `1766482380000`, `1766482980000`. Authorized read-only same-DB join to `TENANT_DB.store_products` (`name`, `unit`).

## 5. Multi-Tenancy & Isolation
Physical DB-per-tenant via `TenantDataSourceManagerService` + logical `gym_id` + `branch_id` + `deleted_at IS NULL` predicates derived exclusively from verified JWT/`TenantContext`.

## 6. Endpoint Inventory
- `GET /api/v1/manager/store/orders` (`search`, `method`, `status`, `startDate`, `endDate`, `sortOrder`, `page`, `limit`, `format`)
- `GET /api/v1/manager/store/orders/:id` (`?format=json|rag`)

## 7. Authentication & RBAC
Centralized JWT guard + `@Roles(UserRole.MANAGER)`. Missing actor returns `401 STORE.AUTH.UNAUTHENTICATED`.

## 8. Input Validation & Mass-Assignment Protection
DTOs enforce `class-validator` + `class-transformer` (`method` allowlisted against DB CHECK constraint, `status` against `store_orders_status_enum`, ISO `YYYY-MM-DD` date regex, `startDate <= endDate` check, pagination bounds).

## 9. Response Envelope & Error Taxonomy
Host `ResponseInterceptor` wraps JSON in canonical `ApiResponse<T>`. Typed exceptions map `400`, `401`, `404`, and `500` with stable `STORE.*` codes and zero SQL/stack leakage.

## 10. Four-Way Enum Parity (Rule 95)
- `status`: `PENDING`, `PAID`, `CANCELLED`, `REFUNDED` (`store_orders_status_enum`). Note `SOURCE_CONFLICT`: FE MSW fixtures use `'COMPLETED'` while DB enum is authoritative (`PENDING|PAID|CANCELLED|REFUNDED`).
- `return_status`: `NONE`, `PARTIAL`, `FULL` (`store_orders_return_status_enum`).
- `method`: `CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE`, `ONLINE_GATEWAY` (`CHK_store_orders_method_valid`); legacy `NULL` serializes honestly to `'UNSPECIFIED'`.

## 11. Money, Currency & Precision (Rule 109)
`total_minor`, `gst_amount_minor`, `unit_price_minor`, `line_total_minor` are non-negative integers + ISO-4217 uppercase `currency` (`'INR'` default).

## 12. Business Invariants & Query Behavior
- Batched line-item fetch via `ANY($3::uuid[])` eliminates N+1 queries.
- `startDate > endDate` throws `400 STORE.ORDER.INVALID_DATE_RANGE`.
- Deterministic ordering: `ORDER BY o."created_at" {ASC|DESC}, o."id" {ASC|DESC}`.

## 13. Concurrency, Transactions & Idempotency
Read-only module (zero mutations; `Idempotency-Key` not required on `GET` per Rule 103).

## 14. Events & Audit Logging
Zero mutation events emitted (order writes live in `store-point-of-sale/`).

## 15. Caching & Invalidation
No local Redis pool or uncoordinated cache added.

## 16. Background Jobs & External Integrations
None owned. WhatsApp receipt share link is constructed FE-side only.

## 17. Rule 0I & Rule 75 Compliance
18 executable TS source files (`5–20` Goldilocks target). Single cohesive read-only lifecycle. All files strictly within Rule 75 line limits.

## 18. Internationalization (Rule 107)
Co-located `store-order-management-locales/{en,hi}/manager-store-order-management-{errors,messages}.json`.

## 19. Universal RAG Projection (Rule 117)
Both `GET` routes support `?format=rag` via local `manager-store-order-management-rag.mapper.ts`.

## 20. Migrations & Rollback
- Initial: `1766480160000-ManagerStoreOrders-CreateOrdersTables.ts`
- Drift 1: `1766482380000-ManagerStoreOrders-AddMethodColumn.ts`
- Forward: `1766482980000-ManagerStoreOrders-AddNotesGstAndReturnStatus.ts` (`ADDITIVE / REVERSIBLE`)
Registered chronologically in `src/database/tenant-runtime-migrations.registry.ts` (`80` total).

## 21. Verification & Test Coverage
Unit + contract Jest suites + 8-state mock scenarios + standalone harness/seed under `store-order-management-tests/`. Live PG execution is `DEFERRED_TO_HOST_RUNTIME`.

## 22. Known Gaps & Open Notes
- `SOURCE_CONFLICT`: FE MSW fixtures display `status: 'COMPLETED'`; authoritative DB enum uses `PENDING | PAID | CANCELLED | REFUNDED`. FE status filter/badge alignment recommended when integrating live API.
- Live disposable PostgreSQL migration execution (`1766482980000`) and `information_schema` diff remain `DEFERRED_TO_HOST_RUNTIME`.
- Sibling `store-point-of-sale/` (order creation) and `sales-overview/` remain untouched.
