# AI Repair Scope — `operations-leave-requests`

- **Unit:** 15 (`src/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/`)
- **Role / Domain:** `backend-trainer` / `trainer-operations`
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/**` (+ authorized wiring in `trainer-operations.module.ts`, `trainer-operations-*.{md,json}`, `src/core/event-registry.constants.ts`).
- **Read-Only Reference:** `frontend/src/app/frontend_trainer/trainer_operations/operations_leave_requests/**` (contracts only).
- **Protected / Untouched:** `frontend/**`, `backend/backend-e2e/**`, `backend/backend-selenium/**`, sibling trainer sub-modules (Units 12–14), existing `trainer-leave-request.entity.ts` & `1766480700000` migration, live user DB.
- **External Core Budget:** `4/7` slots (`TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`).
- **Owned Tables:** `TENANT_DB.trainer_leave_requests` (`1766480700000-TrainerLeaves-CreateLeaveRequestsTable.ts`).
