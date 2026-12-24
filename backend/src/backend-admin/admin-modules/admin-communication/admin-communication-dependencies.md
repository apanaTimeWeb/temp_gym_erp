# Domain: `admin-communication` — Dependencies

## `communication-notices-and-announcements`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Read-Only Lookup:** `branches`.
- **Emitted Outbox Events:** `COMM.ANNOUNCEMENT.CREATED`, `COMM.ANNOUNCEMENT.UPDATED`, `COMM.ANNOUNCEMENT.DELETED`, `COMM.ANNOUNCEMENT.PIN_TOGGLED`.
- **Sibling Module Coupling:** NONE.

## `communication-notifications-center`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Read-Only Join:** `branches`.
- **Emitted Outbox Events:** `COMM.NOTIFICATION.READ`, `COMM.NOTIFICATION.READ_ALL`.
- **Sibling Module Coupling:** NONE.

## `communication-whatsapp-campaigns`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `members`, `member_subscriptions`, `branches`.
- **Sibling Module Coupling:** NONE.
