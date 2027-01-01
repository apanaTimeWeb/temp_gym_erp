# AI Repair Scope — `coaching-progress-comparison`

- **Role:** `trainer`
- **Domain:** `trainer-coaching`
- **Submodule:** `coaching-progress-comparison` (Unit 11/17 — completes **6/6** in `trainer-coaching`)
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/**`
- **Authorized Shared Wiring:** `trainer-coaching.module.ts`, `trainer-coaching-{dependencies.md,collection.json,backend-*.md}`
- **Read-Only Dependencies:** `frontend/src/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/**`, `TENANT_DB.{staff,members,pt_assignments,member_progress_logs}` (non-sensitive columns only)
- **Owned Tables / Migrations:** NONE (zero duplicate DDL)
- **Excluded / Untouched:** `frontend/`, `backend-e2e/`, `backend-selenium/`, Unit 10 `/trainer/trainer_progress_tracking/*`
- **Consumed Host Core Slots:** `2/7` (`TenantDataSourceManagerService`, `TenantContextService`)
