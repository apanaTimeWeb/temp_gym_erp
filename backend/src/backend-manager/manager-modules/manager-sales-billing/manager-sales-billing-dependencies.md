# Dependencies — `manager-sales-billing`

## Core Host Contracts Consumed
- `store-products-catalog` (5/7 slots): `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- `store-order-management` (2/7 slots): `TenantContextService`, `TenantDataSourceManagerService`.
- `sales-overview` (2/7 slots): `TenantContextService`, `TenantDataSourceManagerService`.
- `store-point-of-sale` (4/7 slots): `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`.

## Same-DB Read-Only Joins
- `TENANT_DB.store_orders` (owner: `manager-sales-billing/store-order-management`) — settled `PAID` aggregate for `/summary` and `sales-overview`; POS checkout inserts via authorized SQL.
- `TENANT_DB.store_products` (owner: `manager-sales-billing/store-products-catalog`) — read-only item `name`/`unit` lookup for order history; POS checkout locks `FOR UPDATE` and decrements stock atomically.
- `TENANT_DB.{tenant_settings,payments,payment_refunds,members,member_subscriptions,membership_plans}` — read-only Rule 118 reporting aggregates for `sales-overview`; POS reads `tenant_settings` and validates optional `members.id`.

## Cross-Submodule Events
- Emitted: `STORE.PRODUCT.CREATED`, `STORE.PRODUCT.UPDATED`, `STORE.PRODUCT.DELETED`, `STORE.ORDER.CREATED`
- Consumed: None
