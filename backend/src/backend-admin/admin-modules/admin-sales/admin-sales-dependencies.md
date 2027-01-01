# Domain: `admin-sales` — Dependencies

## `sales-overview`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `payments`, `members`, `branches`, `tenant_settings`.
- **Sibling Module Coupling:** NONE.

## `sales-membership-growth-report`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `tenant_settings`, `branches`, `members`, `member_subscriptions`.
- **Sibling Module Coupling:** NONE.

## `sales-membership-report`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `tenant_settings`, `branches`, `membership_plans`, `member_subscriptions`, `members`, `coupons`, `payment_refunds`.
- **Sibling Module Coupling:** NONE.

## `sales-memberships`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `tenant_settings`, `branches`, `membership_plans`, `members`, `member_subscriptions`.
- **Sibling Module Coupling:** NONE.

## `sales-pending-payments`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `tenant_settings`, `branches`, `membership_plans`, `members`, `member_subscriptions`.
- **Sibling Module Coupling:** NONE.

## `sales-store-sales`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `tenant_settings`, `branches`, `members`, `store_orders`, `store_order_items`, `store_products`.
- **Sibling Module Coupling:** NONE.
