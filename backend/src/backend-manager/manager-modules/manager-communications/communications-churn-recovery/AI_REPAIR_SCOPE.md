# AI Repair Scope — `communications-churn-recovery`

- **Writable Scope:** `src/backend-manager/manager-modules/manager-communications/communications-churn-recovery/**`
- **Role / Domain:** `manager` / `manager-communications`
- **Owned Table:** `TENANT_DB.win_back_outreach` (`1766483340000-ManagerCommChurnRecovery-CreateWinBackOutreachTable.ts`)
- **Read-Only Same-DB Tables:** `members`, `member_subscriptions`, `membership_plans`, `tenant_settings`
- **Sibling Imports:** `0` (strictly forbidden; zero writes to `campaigns` / `campaign_recipients` / `members`)
- **Core Slot Budget:** `5/7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Frontend Counterpart (Read-Only):** `frontend/src/app/frontend_manager/manager_communications/communications_churn_recovery/`
