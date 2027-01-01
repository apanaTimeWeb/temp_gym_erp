# AI_REPAIR_SCOPE — `admin-finance/finance-payroll-management`

- **Role:** `admin`
- **Domain:** `admin-finance`
- **Submodule:** `finance-payroll-management`
- **Database Ownership:** `TENANT_DB.payrolls` (base migration `1766479140000`, additive forward migration `1766481600000-AdminFinancePayroll-AddPayrollMetadataAndConstraints.ts`)
- **Read-Only Same-DB Joins:** `staff`, `branches` (strictly inside caller `gym_id`)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Zero Sibling Table Writes:** Downstream ledger postings (`SALARY_GENERATED`, `SALARY_PAID`) are requested via durable transactional `events_outbox` (`PAYROLL.RECORD.CREATED`, `PAYROLL.RECORD.UPDATED`, `PAYROLL.RECORD.PAID`).
- **Zero Route Collision:** `/admin/hr/staff*` stays owned by Unit 4 (`hr-staff-management`); `/admin/hr/summary` stays owned by Unit 11 (`finance-staff-ledger-management`).
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 8 `admin-finance` submodules (pending)
