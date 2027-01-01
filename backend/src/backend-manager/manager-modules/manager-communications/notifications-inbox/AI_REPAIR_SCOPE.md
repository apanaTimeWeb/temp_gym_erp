# AI Repair Scope — `notifications-inbox`

- **Writable Scope:** `src/backend-manager/manager-modules/manager-communications/notifications-inbox/**`
- **Role / Domain:** `manager` / `manager-communications`
- **Table Ownership:** Zero duplicate DDL — operates on `TENANT_DB.notifications` (singly owned by `admin-communication/communication-notifications-center`, Rule 39A) with strict `(gym_id, branch_id/null, recipient_user_id, deleted_at IS NULL)` scoping
- **Read-Only Reference:** `TENANT_DB.tenant_settings`
- **Sibling Imports:** `0`
- **Core Slot Budget:** `5/7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Frontend Counterpart (Read-Only):** `frontend/src/app/frontend_manager/manager_communications/notifications_inbox/`
