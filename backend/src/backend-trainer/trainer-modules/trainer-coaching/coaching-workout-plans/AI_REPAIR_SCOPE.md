# AI Repair Scope — `coaching-workout-plans`

- **Role:** `trainer`
- **Domain:** `trainer-coaching`
- **Submodule:** `coaching-workout-plans` (Unit 7/17)
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/**`
- **Authorized Shared Wiring:** `trainer-coaching.module.ts`, `src/core/event-registry.constants.ts`, `trainer-coaching-{dependencies.md,collection.json,backend-*.md}`
- **Read-Only Dependencies:** `frontend/src/app/frontend_trainer/trainer_coaching/coaching_workout_plans/**`, `TENANT_DB.workout_plans` / `TENANT_DB.assigned_workout_plans` (owned by `backend-manager/workout-plan-management`), `staff` / `members` / `pt_assignments`
- **Owned Tables / Migrations:** NONE (zero duplicate DDL)
- **Excluded / Untouched:** `coaching-exercise-management` (owns `/trainer/trainer_workout/exercises`), `frontend/`, `backend-e2e/`, `backend-selenium/`
- **Consumed Host Core Slots:** `4/7` (`TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`)
