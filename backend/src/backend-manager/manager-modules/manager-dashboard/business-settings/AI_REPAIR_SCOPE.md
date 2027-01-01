# AI Repair Scope — `business-settings`

- **Writable Scope:** `src/backend-manager/manager-modules/manager-dashboard/business-settings/**`
- **Role / Domain:** `manager` / `manager-dashboard`
- **Table Ownership:** Zero duplicate DDL — persists namespaced `manager_*` keys in `TENANT_DB.tenant_settings` (singly owned by `admin-settings/settings-management`, Rule 39A)
- **Sibling Imports:** `0`
- **Core Slot Budget:** `5/7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Frontend Counterpart (Read-Only):** `frontend/src/app/frontend_manager/manager_dashboard/business_settings/`
