# AI_REPAIR_SCOPE — `manager-maintenance/maintenance-requests`

- **Writable Sub-Module Root:** `src/backend-manager/manager-modules/manager-maintenance/maintenance-requests/**`
- **Role / Domain:** `manager` / `manager-maintenance`
- **Owned Database Table:** `TENANT_DB.maintenance_requests` (`BaseBranchEntity`, `BRANCH_SCOPED`)
- **Host Wiring Allowed (minimal registration only):**
  - `src/backend-manager/manager-modules/manager-maintenance/manager-maintenance.module.ts`
  - `src/backend-manager/backend-manager.module.ts`
  - `src/core/event-registry.constants.ts`
  - `src/database/tenant-runtime-migrations.registry.ts`
- **Forbidden Edits:**
  - Any file under `frontend/**` (read-only contract reference).
  - Any sibling module under `src/backend-manager/manager-modules/**` or other roles.
  - Applied migration `1766479920000-ManagerMaintenance-CreateMaintenanceTable.ts`.
  - Any external Python API E2E (`backend-e2e/`) or Selenium (`backend-selenium/`) files during unit scope.
  - Any unapproved dependency install in `package.json`.
- **Known Contract Drifts (Recorded, Not Mutated in FE):**
  - `CONFIG_DRIFT` #1: Frontend `manager_maintenance_requests.url_config.ts` calls `/manager/maintenance` without `/api/v1`; backend serves `/api/v1/manager/maintenance` per Rule 26.
  - `CONFIG_DRIFT` #2: Frontend sends integer minor units as `estimatedCost` (without `_minor` suffix or `currency`); backend persists `estimated_cost_minor` + `currency` (ISO-4217, default `'INR'`) and accepts/emits both `estimatedCostMinor` and legacy `estimatedCost` alias (`400` if both supplied with mismatched values).
