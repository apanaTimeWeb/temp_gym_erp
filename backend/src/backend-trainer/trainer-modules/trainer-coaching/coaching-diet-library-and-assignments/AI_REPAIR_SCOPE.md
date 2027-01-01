# AI Repair Scope — `coaching-diet-library-and-assignments`

- **Role:** `trainer`
- **Domain:** `trainer-coaching`
- **Submodule:** `coaching-diet-library-and-assignments` (Unit 8/17)
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/**`
- **Authorized Shared Wiring:** `trainer-coaching.module.ts`, `src/core/event-registry.constants.ts`, `trainer-coaching-{dependencies.md,collection.json,backend-*.md}`
- **Read-Only Dependencies:** `frontend/src/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/**`, `TENANT_DB.diet_plans` / `assigned_diet_plans` (owned by `backend-manager/library-diet-plans`), `staff`, `members`, `pt_assignments`
- **Owned Tables / Migrations:** NONE (zero duplicate DDL)
- **Excluded / Untouched:** `frontend/`, `backend-e2e/`, `backend-selenium/`
- **Consumed Host Core Slots:** `4/7` (`TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`)
