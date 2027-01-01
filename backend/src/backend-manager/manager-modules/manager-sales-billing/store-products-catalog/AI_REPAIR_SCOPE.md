# AI_REPAIR_SCOPE — `store-products-catalog`

- **Role:** `manager`
- **Domain:** `manager-sales-billing`
- **Submodule:** `store-products-catalog`
- **Physical Path:** `src/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/`
- **Base API Path:** `/api/v1/manager/store` (`products`, `products/:id`, `summary`)
- **Owned Table:** `TENANT_DB.store_products` (single DDL/entity owner per Rule 39A)
- **Read-Only Same-DB Joins:** `TENANT_DB.store_orders` (settled `PAID` order count/revenue aggregate for `/summary` only)
- **Core Dependency Slots Consumed:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Emitted Events:** `STORE.PRODUCT.CREATED`, `STORE.PRODUCT.UPDATED`, `STORE.PRODUCT.DELETED`
- **Consumed Events:** None
- **Forbidden Edits:** Sibling `store-order-management/`, `store-point-of-sale/`, `sales-overview/`, `frontend/`, external Python E2E/Selenium.
- **Writable Scope:** This submodule directory + host registration (`backend-manager.module.ts`, `event-registry.constants.ts`, `tenant-runtime-migrations.registry.ts`).
