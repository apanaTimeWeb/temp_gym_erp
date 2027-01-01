# AI Repair Scope — `staff-directory`

- **Unit:** `src/backend-manager/manager-modules/manager-staff-hr/staff-directory`
- **Role / Domain:** `manager` / `manager-staff-hr`
- **Endpoints Owned (1:1 — 6 total):**
  - `GET /api/v1/manager/hr/staff` (`?format=rag`)
  - `GET /api/v1/manager/hr/staff/:staffId/attendance?month=YYYY-MM` (registered before `:id`, `?format=rag`)
  - `GET /api/v1/manager/hr/staff/:id` (`?format=rag`)
  - `POST /api/v1/manager/hr/staff` (`@Idempotent()`)
  - `PATCH /api/v1/manager/hr/staff/:id` (`@Idempotent()`)
  - `DELETE /api/v1/manager/hr/staff/:id` (`@Idempotent()`)
- **Core Slots Consumed:** `5/7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`)
- **Owned Tables / Migrations:** None (reuses `TENANT_DB.{staff,branch_staff,branches,payrolls,ledger_entries,attendance_records}` via parameterized SQL)
- **Events Emitted:** `STAFF.MEMBER.{CREATED,UPDATED,DELETED}`
