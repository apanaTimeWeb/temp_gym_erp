# AI Repair Scope — `communications-history`

- **Writable Scope:** `src/backend-manager/manager-modules/manager-communications/communications-history/**`
- **Role / Domain:** `manager` / `manager-communications`
- **Mode:** Strictly READ-ONLY (zero mutations, zero owned tables, zero migrations)
- **Read-Only Same-DB Tables:** `TENANT_DB.manager_campaigns` (owned by `communications-compose`), `TENANT_DB.tenant_settings`
- **Sibling Imports:** `0`
- **Core Slot Budget:** `3/7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`)
- **Frontend Counterpart (Read-Only):** `frontend/src/app/frontend_manager/manager_communications/communications_history/`
