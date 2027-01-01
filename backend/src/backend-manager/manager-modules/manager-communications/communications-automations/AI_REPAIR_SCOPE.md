# AI_REPAIR_SCOPE — `manager-communications/communications-automations`

- **Writable Sub-Module Root:** `src/backend-manager/manager-modules/manager-communications/communications-automations/**`
- **Role / Domain:** `manager` / `manager-communications`
- **Owned Database Table:** `TENANT_DB.communication_automations` (`BaseBranchEntity`, `BRANCH_SCOPED`)
- **Host Wiring Allowed (minimal registration only):**
  - `src/backend-manager/manager-modules/manager-communications/manager-communications.module.ts`
  - `src/backend-manager/backend-manager.module.ts`
  - `src/core/event-registry.constants.ts`
  - `src/database/tenant-runtime-migrations.registry.ts`
- **Forbidden Edits:**
  - Any file under `frontend/**` (read-only contract reference).
  - Any sibling module inside `manager-communications/` (`churn-recovery`, `compose`, `history`, `notifications-inbox`) or other domains/roles.
  - Applied migration `1766479740000-ManagerCommAutomations-CreateAutomationsTable.ts`.
  - Any external Python API E2E (`backend-e2e/`) or Selenium (`backend-selenium/`) files during unit scope.
  - Any unapproved dependency install in `package.json`.
- **Notes:**
  - Exact 1:1 `/api/v1/manager/communications/automations` match with frontend `url_config.ts` (zero prefix drift).
  - Scheduled dispatch workers (BullMQ) are not owned by this rule-CRUD sub-module; only durable outbox config events are emitted.
