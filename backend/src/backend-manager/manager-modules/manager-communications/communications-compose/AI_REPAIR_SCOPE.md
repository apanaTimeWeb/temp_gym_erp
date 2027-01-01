# AI Repair Scope — `communications-compose`

- **Writable Scope:** `src/backend-manager/manager-modules/manager-communications/communications-compose/**`
- **Role / Domain:** `manager` / `manager-communications`
- **Owned Table:** `TENANT_DB.manager_campaigns` (`1766483400000-ManagerCommCompose-CreateManagerCampaignsTable.ts`)
- **Read-Only Same-DB Tables:** `members`, `member_subscriptions`, `tenant_settings`
- **Sibling Imports:** `0` (strictly forbidden; zero writes to `admin-communication` `campaigns` / `campaign_recipients`)
- **Core Slot Budget:** `5/7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Frontend Counterpart (Read-Only):** `frontend/src/app/frontend_manager/manager_communications/communications_compose/`
