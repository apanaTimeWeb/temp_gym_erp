# AI Repair Scope — `payroll-and-ledger`

- **Unit:** `src/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger`
- **Role / Domain:** `manager` / `manager-staff-hr`
- **Endpoints Owned (1:1 — 10 total):**
  - `GET /api/v1/manager/hr/payrolls` (`?format=rag`)
  - `GET /api/v1/manager/hr/payrolls/:id` (`?format=rag`)
  - `POST /api/v1/manager/hr/payrolls/generate` (`@Idempotent()`, registered before `:id`)
  - `POST /api/v1/manager/hr/payrolls` (`@Idempotent()`)
  - `PATCH /api/v1/manager/hr/payrolls/:id` (`@Idempotent()`)
  - `PATCH /api/v1/manager/hr/payrolls/:id/status` (`@Idempotent()`)
  - `GET /api/v1/manager/hr/summary` (`?format=rag`)
  - `GET /api/v1/manager/hr/ledger/:staffId` (`?format=rag`)
  - `POST /api/v1/manager/hr/ledger/advance` (`@Idempotent()`)
  - `POST /api/v1/manager/hr/ledger/paydue` (`@Idempotent()`)
- **Sibling Split:** `GET /manager/hr/staff`, `GET /manager/hr/staff/:id`, and `GET /manager/hr/staff/:staffId/attendance` belong to `staff-directory` (Unit 31).
- **Core Slots Consumed:** `4/7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`)
- **Owned Tables / Migrations:** None (reuses `TENANT_DB.{payrolls,salary_advances,staff_dues,ledger_accounts,ledger_entries,staff,tenant_settings}` via parameterized SQL)
- **Events Emitted:** `PAYROLL.RECORD.{CREATED,GENERATED,UPDATED}`, `STAFF_LEDGER.{ADVANCE.GIVEN,DUE.PAID}`
