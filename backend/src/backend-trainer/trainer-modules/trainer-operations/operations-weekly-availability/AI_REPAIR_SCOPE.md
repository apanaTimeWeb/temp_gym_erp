# AI Repair Scope — `operations-weekly-availability`

- **Role:** `trainer`
- **Domain:** `trainer-operations`
- **Submodule:** `operations-weekly-availability` (Unit 12/17)
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/**`
- **Authorized Shared Wiring:** `trainer-operations.module.ts`, `backend-trainer.module.ts`, `src/core/event-registry.constants.ts`, `trainer-operations-{dependencies.md,collection.json,backend-*.md}`
- **Read-Only Dependencies:** `frontend/src/app/frontend_trainer/trainer_operations/operations_weekly_availability/**`, `TENANT_DB.{staff,trainer_leave_requests}`
- **Owned Tables / Migrations:** `TENANT_DB.trainer_availability` (`1766480760000-TrainerAvail-CreateAvailabilityTable.ts`, already registered — preserved untouched)
- **Excluded / Untouched:** `frontend/`, `backend-e2e/`, `backend-selenium/`, Unit 15 leave mutations
- **Consumed Host Core Slots:** `4/7` (`TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`)
