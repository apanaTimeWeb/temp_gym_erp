# Domain: `admin-dashboard` — Dependencies

## `dashboard-overview`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Tables (`TENANT_DB`):** `branches`, `tenant_settings`, `members`, `member_subscriptions`, `membership_plans`, `staff`, `store_products`, `inquiries`, `payments`, `payment_refunds`, `expenses`, `attendance_records`, `gym_health_alerts`.
- **Emitted Events:** NONE (read-only).
- **Sibling Module Coupling:** NONE.
