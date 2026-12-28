# Dependencies — `manager-staff-hr`

## Core Host Contracts Consumed
- `payroll-and-ledger` (4/7 slots): `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`.
- `staff-directory` (5/7 slots): `TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `AesEncryptionService`.

## Shared Same-DB Tables
- `TENANT_DB.payrolls`, `salary_advances`, `staff_dues`, `ledger_accounts`, `ledger_entries` (owned by `backend-admin/admin-finance`).
- `TENANT_DB.staff`, `branch_staff`, `branches`, `attendance_records`, `tenant_settings` (read/lock/authorized write references).

## Cross-Submodule Events
- Emitted: `PAYROLL.RECORD.CREATED`, `PAYROLL.RECORD.GENERATED`, `PAYROLL.RECORD.UPDATED`, `STAFF_LEDGER.ADVANCE.GIVEN`, `STAFF_LEDGER.DUE.PAID`, `STAFF.MEMBER.CREATED`, `STAFF.MEMBER.UPDATED`, `STAFF.MEMBER.DELETED`
- Consumed: None
