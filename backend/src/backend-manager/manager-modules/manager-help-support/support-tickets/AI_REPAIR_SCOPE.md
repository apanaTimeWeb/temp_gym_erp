# AI_REPAIR_SCOPE — `manager-help-support/support-tickets`

- **Writable Sub-Module Root:** `src/backend-manager/manager-modules/manager-help-support/support-tickets/**`
- **Role / Domain:** `manager` / `manager-help-support`
- **Owned Database Table:** `TENANT_DB.support_tickets` (`BaseBranchEntity`, `BRANCH_SCOPED`)
- **Host Wiring Allowed (minimal registration only):**
  - `src/backend-manager/manager-modules/manager-help-support/manager-help-support.module.ts`
  - `src/backend-manager/backend-manager.module.ts`
  - `src/core/event-registry.constants.ts`
  - `src/database/tenant-runtime-migrations.registry.ts`
- **Forbidden Edits:**
  - Any file under `frontend/**` (read-only contract reference).
  - Any sibling module under `src/backend-manager/manager-modules/**` or other roles.
  - Applied migration `1766480040000-ManagerSupport-CreateSupportTicketsTable.ts`.
  - Any external Python API E2E (`backend-e2e/`) or Selenium (`backend-selenium/`) files during unit scope.
  - Any unapproved dependency install in `package.json`.
- **Notes:**
  - Route prefix `/api/v1/manager/support-tickets` matches frontend `manager_support_tickets.url_config.ts` 1:1 (zero prefix drift).
  - Frontend `SUPPORT_HOTLINE_HREF` (`tel:+919876500000`) remains a `CONTRACT_MISSING` placeholder until tenant/branch hotline field is contracted.
