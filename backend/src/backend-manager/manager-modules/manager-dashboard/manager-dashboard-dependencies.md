# Domain Dependencies — `manager-dashboard`

## Consumed Host Infrastructure (`<=7` budget per submodule)
- `business-settings` (`5/7`): `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`
- `dashboard-overview` (`3/7`): `TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`
- `profile-and-security` (`5/7`): `MasterDataSourceProvider`, `TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`

## Same-DB Table References (`TENANT_DB` / `MASTER_DB`)
- `tenant_settings` (`business-settings`, namespaced `manager_*` keys; table singly owned by `admin-settings/settings-management`)
- `members`, `member_subscriptions`, `membership_plans`, `payments`, `payment_refunds`, `staff`, `store_products`, `inquiries`, `attendance_records`, `pt_assignments`, `tenant_settings` (`dashboard-overview` — read-only)
- `MASTER_DB.users`, `auth_user_tenant_memberships`, `auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`, `events_outbox`, `audit_logs`, `idempotency_keys` (`profile-and-security`; auth tables owned by `backend-auth`)
- `TENANT_DB.branches` (`profile-and-security` — read-only lookup for `branchName`)

## Emitted Outbox Events
- `SETTINGS.TENANT.UPDATED` (shared canonical event)
- `PROFILE.ACCOUNT.UPDATED` (`profile-and-security`)
- `PROFILE.PASSWORD.UPDATED` (`profile-and-security`)

## Sibling Module Imports
- None (`0`).
