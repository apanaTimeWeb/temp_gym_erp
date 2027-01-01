# AI_REPAIR_SCOPE — `pt-assignments`

- **Role:** `manager`
- **Domain:** `manager-schedule-personal-training`
- **Submodule:** `pt-assignments`
- **Physical Path:** `src/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/`
- **Base API Path:** `/api/v1/manager/pt` (`kpis`, `workload`, `packages`, `assignments`, `assignments/:id`, `assignments/:id/complete-session`)
- **Owned Tables:** `TENANT_DB.pt_packages`, `TENANT_DB.pt_assignments` (single DDL/entity owner per Rule 39A)
- **Read-Only Same-DB Joins:** `TENANT_DB.members`, `TENANT_DB.staff`, `TENANT_DB.branch_staff`, `TENANT_DB.staff_ratings`, `TENANT_DB.coaching_sessions`
- **Core Dependency Slots Consumed:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Emitted Events:** `PT.ASSIGNMENT.CREATED`, `PT.SESSION.COMPLETED`
- **Consumed Events:** None
- **Forbidden Edits:** Sibling `trainer-schedule/`, `frontend/`, external Python E2E/Selenium.
- **Writable Scope:** This submodule directory + domain aggregator + host wiring (`backend-manager.module.ts`, `event-registry.constants.ts`, `tenant-runtime-migrations.registry.ts`).
