# AI Repair Scope — `dashboard-overview`

- **Unit:** 17 (`src/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/`)
- **Role / Domain:** `backend-trainer` / `trainer-dashboard`
- **Writable Scope:** `src/backend-trainer/trainer-modules/trainer-dashboard/**` (+ authorized wiring in `backend-trainer.module.ts`).
- **Read-Only Reference:** `frontend/src/app/frontend_trainer/trainer_dashboard/dashboard_overview/**`.
- **Protected / Untouched:** `frontend/**`, `backend/backend-e2e/**`, `backend/backend-selenium/**`, sibling trainer sub-modules, live user DB.
- **External Core Budget:** `2/7` slots (`TenantDataSourceManagerService`, `TenantContextService`).
- **Owned Tables:** `NONE` (pure read-only aggregator; zero writes, zero events).
