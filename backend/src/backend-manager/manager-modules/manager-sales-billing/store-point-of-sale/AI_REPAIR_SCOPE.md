# AI Repair Scope — `store-point-of-sale`

- **Unit:** `src/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale`
- **Role / Domain:** `manager` / `manager-sales-billing`
- **Endpoint Owned (1:1):** `POST /api/v1/manager/store/orders` (`@Idempotent()`, UUIDv4 `Idempotency-Key`)
- **Sibling Route Split (No Conflict):**
  - `GET /api/v1/manager/store/products` stays owned by `store-products-catalog` (Unit 8).
  - `GET /api/v1/manager/store/orders` + `/:id` stay owned by `store-order-management` (Unit 9).
- **Core Slots Consumed:** `4/7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`)
- **Owned Tables / Migrations:** None (reuses `TENANT_DB.store_orders`, `store_order_items`, `store_products` via parameterized SQL with zero sibling entity imports)
- **Events Emitted:** `STORE.ORDER.CREATED` (registered in `EVENT_REGISTRY.MANAGER`)
- **Frontend Scope:** Read-only contract source (`frontend/src/app/frontend_manager/manager_sales_billing/store_point_of_sale`)
- **Excluded Scope:** Python API E2E, Selenium, frontend edits, production DB operations
