# AI Repair Scope — `earnings-overview-and-ledger`

- **Unit:** 16 (`src/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/`)
- **Role / Domain:** `backend-trainer` / `trainer-earnings`
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-earnings/**` (+ authorized wiring in `backend-trainer.module.ts`, `src/core/event-registry.constants.ts`).
- **Read-Only Reference:** `frontend/src/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/**`, `admin-finance` (`payrolls`, `salary_advances`, `ledger_entries`).
- **Protected / Untouched:** `frontend/**`, `backend/backend-e2e/**`, `backend/backend-selenium/**`, sibling trainer sub-modules, live user DB.
- **External Core Budget:** `4/7` slots (`TenantDataSourceManagerService`, `TenantContextService`, `UnitOfWorkService`, `IdempotencyService`).
- **Owned Tables:** `NONE` (reads `payrolls`, `staff`, `coaching_sessions`; inserts `PENDING` requests into `admin-finance`-owned `TENANT_DB.salary_advances`; zero direct `ledger_entries` writes).
