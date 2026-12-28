# AI Repair Scope — `coaching-individual-progress`

- **Role:** `trainer`
- **Domain:** `trainer-coaching`
- **Submodule:** `coaching-individual-progress` (Unit 10/17)
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/**`
- **Authorized Shared Wiring:** `trainer-coaching.module.ts`, `src/core/event-registry.constants.ts`, `trainer-coaching-{dependencies.md,collection.json,backend-*.md}`
- **Read-Only Dependencies:** `frontend/src/app/frontend_trainer/trainer_coaching/coaching_individual_progress/**`, `TENANT_DB.{staff,members,pt_assignments}`
- **Owned Tables / Migrations:** `TENANT_DB.member_progress_logs` (`1766480580000-TrainerProgress-CreateProgressLogsTable.ts`, already registered — preserved untouched)
- **Excluded / Untouched:** `frontend/`, `backend-e2e/`, `backend-selenium/`
- **Consumed Host Core Slots:** `5/7` (`TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`)
