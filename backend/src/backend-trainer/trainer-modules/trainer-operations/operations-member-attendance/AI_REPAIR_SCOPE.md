# AI Repair Scope — `operations-member-attendance`

- **Unit:** 14 (`src/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/`)
- **Role / Domain:** `backend-trainer` / `trainer-operations`
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/**` (+ authorized wiring in `trainer-operations.module.ts`, `trainer-operations-*.{md,json}`, `src/core/event-registry.constants.ts`).
- **Read-Only Reference:** `frontend/src/app/frontend_trainer/trainer_operations/operations_member_attendance/**` (contracts only), `admin-attendance/attendance-dashboard` (`attendance_records` owner).
- **Protected / Untouched:** `frontend/**`, `backend/backend-e2e/**`, `backend/backend-selenium/**`, sibling trainer sub-modules (incl. Unit 13), live user DB.
- **External Core Budget:** `4/7` slots (`TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`).
- **Owned Tables:** `NONE` (uses `admin-attendance`-owned `TENANT_DB.attendance_records`).
