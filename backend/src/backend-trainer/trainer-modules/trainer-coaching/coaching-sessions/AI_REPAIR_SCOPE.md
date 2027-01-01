# AI Repair Scope — `coaching-sessions`

- **Role:** `trainer`
- **Domain:** `trainer-coaching`
- **Submodule:** `coaching-sessions` (Unit 9/17)
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/**`
- **Authorized Shared Wiring:** `trainer-coaching.module.ts`, `src/core/event-registry.constants.ts`, `trainer-coaching-{dependencies.md,collection.json,backend-*.md}`
- **Read-Only Dependencies:** `frontend/src/app/frontend_trainer/trainer_coaching/coaching_sessions/**`, `TENANT_DB.{staff,members,pt_assignments}`
- **Owned Tables / Migrations:** `TENANT_DB.coaching_sessions` (`1766480520000-TrainerCoachingSessions-CreateSessionsTable.ts`, already registered — preserved untouched)
- **Excluded / Untouched:** `frontend/`, `backend-e2e/`, `backend-selenium/`
- **Consumed Host Core Slots:** `4/7` (`TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`)
