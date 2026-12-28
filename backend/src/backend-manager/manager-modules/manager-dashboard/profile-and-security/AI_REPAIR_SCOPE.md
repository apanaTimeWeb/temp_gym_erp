# AI Repair Scope — `profile-and-security`

## Editable Scope
- `backend/src/backend-manager/manager-modules/manager-dashboard/profile-and-security/**`

## Authorized Host Wiring Only
- `backend/src/backend-manager/manager-modules/manager-dashboard/manager-dashboard.module.ts`
- `backend/src/backend-manager/manager-modules/manager-dashboard/manager-dashboard-dependencies.md`
- `backend/src/core/event-registry.constants.ts`

## Read-Only References
- `frontend/src/app/frontend_manager/manager_dashboard/profile_and_security/**`
- `backend/src/backend-auth/auth-modules/auth-login/**` (`MASTER_DB.users`, `auth_user_tenant_memberships`)
- `backend/src/backend-auth/auth-modules/auth-session/**` (`auth_device_sessions`, `auth_refresh_tokens`, `auth_push_devices`)
- `backend/src/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/**` (`TENANT_DB.branches`)

## Forbidden Edits
- Zero frontend modifications.
- Zero sibling module imports or cross-DB physical FKs / transactions.
- Zero duplicate DDL/entities for `users`, `auth_*`, or `branches`.
- Zero unauthorized `npm install` or production DB operations.

## Core Contract Budget
- `5/7` slots (`MasterDataSourceProvider`, `TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`).
