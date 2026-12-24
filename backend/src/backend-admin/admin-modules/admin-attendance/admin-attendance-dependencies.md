# Domain: `admin-attendance` — Dependencies

## `attendance-dashboard`
- **Host Core Infra (5/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`.
- **Same-DB Read-Only Joins:** `members`, `branches`, `staff`, `member_subscriptions`, `membership_plans`, `tenant_settings`.
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`ATTENDANCE.STAFF_RECORD.{CREATED,UPDATED}`).
- **Sibling Module Coupling:** NONE.

## `attendance-reports`
- **Host Core Infra (3/7 slots):** `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`.
- **Same-DB Read-Only Queries:** `attendance_records`, `branches`.
- **Sibling Module Coupling:** NONE.
