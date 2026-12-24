# AI_REPAIR_SCOPE — `admin-sales/sales-store-sales`

- **Unit:** 44 / 45 (`admin-sales` 6 / 6 — DOMAIN COMPLETE)
- **Role / Domain / Submodule:** `admin` / `admin-sales` / `sales-store-sales`
- **Backend Path:** `backend/src/backend-admin/admin-modules/admin-sales/sales-store-sales`
- **Frontend Read-Only Path:** `frontend/src/app/frontend_admin/admin_sales/sales_store_sales`
- **Status:** IMPLEMENTED & VERIFIED (pending final check run)
- **Owned Routes (2 read-only):**
  1. `GET /api/v1/admin/sales/store-orders` (`TIER_2_STANDARD_CRUD`, `200ms`, `idempotencyRequired: false`, batched line items, `?format=rag`)
  2. `GET /api/v1/admin/sales/store-summary` (`TIER_3_COMPLEX_SYNC`, `500ms`, `idempotencyRequired: false`, `PAID`-only revenue, low-stock SKUs, `?format=rag`)
- **Core Infra Slots:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`).
- **Cross-Module Writes / Coupling:** ZERO.
- **Database Schema / Migrations:** ZERO new tables or migrations (reads `tenant_settings`, `branches`, `members`, `store_orders`, `store_order_items`, `store_products` in `TENANT_DB`).
- **Honest Schema Gaps:** `store_orders` has no `method` column (`method: 'UNSPECIFIED'`, `methodAvailable: false`, `FCR-169`); `store_products` has no `category` column (`category: 'GENERAL'`, `categoryAvailable: false`, `FCR-169`).
- **Exclusions:** Zero frontend edits (deferred to coordinated `FCR-167..170` to preserve frozen FE Vitest contract), zero Selenium/E2E/API testing, zero unauthorized packages.
