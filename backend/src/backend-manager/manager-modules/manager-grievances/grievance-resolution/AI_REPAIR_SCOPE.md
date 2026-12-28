# AI_REPAIR_SCOPE — `manager-grievances/grievance-resolution`

- **Writable Sub-Module Root:** `src/backend-manager/manager-modules/manager-grievances/grievance-resolution/**`
- **Role / Domain:** `manager` / `manager-grievances`
- **Owned Database Table:** `TENANT_DB.grievances` (`BaseBranchEntity`, `BRANCH_SCOPED`)
- **Host Wiring Allowed (minimal registration only):**
  - `src/backend-manager/manager-modules/manager-grievances/manager-grievances.module.ts`
  - `src/backend-manager/backend-manager.module.ts`
  - `src/core/event-registry.constants.ts`
  - `src/database/tenant-runtime-migrations.registry.ts`
- **Forbidden Edits:**
  - Any file under `frontend/**` (read-only contract reference).
  - Any sibling module under `src/backend-manager/manager-modules/**` or other roles.
  - Applied migration `1766479860000-ManagerGrievances-CreateGrievancesTable.ts`.
  - Any external Python API E2E (`backend-e2e/`) or Selenium (`backend-selenium/`) files during unit scope.
  - Any unapproved dependency install in `package.json`.
- **Known Contract Drift (Recorded, Not Mutated):**
  - Frontend `manager_grievance_resolution.url_config.ts` calls `/manager/grievance` without `/api/v1`; backend serves `/api/v1/manager/grievance` per global NestJS URI versioning (Rule 26). Recorded as `FRONTEND_CHANGE_REQUIRED` / `CONFIG_DRIFT`.
