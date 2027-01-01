# AI Repair Scope — `operations-trainer-attendance`

- **Unit:** 13 (`src/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/`)
- **Role / Domain:** `backend-trainer` / `trainer-operations`
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/**` (+ authorized wiring in `trainer-operations.module.ts`, `trainer-operations-*.{md,json}`, `src/core/event-registry.constants.ts`).
- **Read-Only Reference:** `frontend/src/app/frontend_trainer/trainer_operations/operations_trainer_attendance/**` (contracts only), `admin-attendance/attendance-dashboard` (`attendance_records` entity & migrations).
- **Protected / Untouched:** `frontend/**`, `backend/backend-e2e/**`, `backend/backend-selenium/**`, sibling trainer sub-modules, live user DB.
- **External Core Budget:** `4/7` slots (`TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`).
- **Owned Tables:** `NONE` (reads/writes `admin-attendance`-owned `TENANT_DB.attendance_records`; reads `staff`, `members`, `branches`, `pt_assignments`).
