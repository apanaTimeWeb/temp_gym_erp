# AI_REPAIR_SCOPE — `referrals-rewards`

- **Role:** `manager`
- **Domain:** `manager-reports-referrals`
- **Submodule:** `referrals-rewards`
- **Physical Path:** `src/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/`
- **Base API Path:** `/api/v1/manager/referrals`
- **Owned Table:** `TENANT_DB.referrals` (single DDL/entity owner per Rule 39A)
- **Read-Only Same-DB Joins:** `TENANT_DB.members` (referrer lookup), `TENANT_DB.referral_sources` (optional source existence check)
- **Core Dependency Slots Consumed:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Emitted Events:** `REFERRALS.REFERRAL.CREATED`, `REFERRALS.REWARD.CLAIMED`
- **Consumed Events:** None
- **Forbidden Edits:** Sibling `reports-overview/` module, `frontend/`, `admin-members/members-directory/` entity DDL, `admin-sales/sales-overview/` entity DDL, external Python E2E/Selenium.
- **Writable Scope:** This submodule directory + host registration (`backend-manager.module.ts`, `event-registry.constants.ts`, `tenant-runtime-migrations.registry.ts`).
