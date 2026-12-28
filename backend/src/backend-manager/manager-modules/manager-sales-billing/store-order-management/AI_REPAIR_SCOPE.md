# AI_REPAIR_SCOPE — `store-order-management`

- **Role:** `manager`
- **Domain:** `manager-sales-billing`
- **Submodule:** `store-order-management`
- **Physical Path:** `src/backend-manager/manager-modules/manager-sales-billing/store-order-management/`
- **Base API Path:** `/api/v1/manager/store/orders` (read-only order history + detail)
- **Owned Tables:** `TENANT_DB.store_orders`, `TENANT_DB.store_order_items` (single DDL/entity owner per Rule 39A)
- **Read-Only Same-DB Joins:** `TENANT_DB.store_products` (item `name`, `unit` display lookup only)
- **Core Dependency Slots Consumed:** `2 / 7` (`TenantContextService`, `TenantDataSourceManagerService`)
- **Emitted Events:** None (order creation belongs to sibling `store-point-of-sale/`)
- **Consumed Events:** None
- **Forbidden Edits:** Sibling `store-products-catalog/`, `store-point-of-sale/`, `sales-overview/`, `frontend/`, external Python E2E/Selenium.
- **Writable Scope:** This submodule directory + domain aggregator (`manager-sales-billing.module.ts`, domain docs) + `tenant-runtime-migrations.registry.ts`.
