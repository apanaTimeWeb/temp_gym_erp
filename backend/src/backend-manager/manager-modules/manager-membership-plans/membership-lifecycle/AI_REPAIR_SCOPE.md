# AI_REPAIR_SCOPE — `manager-membership-plans/membership-lifecycle`

- **Writable Sub-Module Root:** `src/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/**`
- **Role / Domain:** `manager` / `manager-membership-plans`
- **Owned Database Tables (`TENANT_DB`, `BaseBranchEntity`):**
  - `member_subscriptions`
  - `membership_change_requests`
- **Authorized Same-DB Cross-Role SQL Access (NO duplicate entity/DDL!):**
  - `membership_plans` (entity/DDL owned exclusively by `admin-billing/billing-plans-catalog`) — manager CRUD endpoints preserved per Anti-Destruction Rule 02.
  - `members` (entity/DDL owned by `admin-members/members-directory`) — read join + status sync (`ACTIVE`/`FROZEN`, never un-blacklists).
- **Host Wiring Allowed:**
  - `src/backend-manager/manager-modules/manager-membership-plans/manager-membership-plans.module.ts`
  - `src/backend-manager/backend-manager.module.ts`
  - `src/core/event-registry.constants.ts`
  - `src/database/tenant-runtime-migrations.registry.ts`
- **Forbidden Edits:** Any file under `frontend/**`, sibling modules, applied migration `1766479680000`, `backend-e2e/`, `backend-selenium/`, `package.json`.
