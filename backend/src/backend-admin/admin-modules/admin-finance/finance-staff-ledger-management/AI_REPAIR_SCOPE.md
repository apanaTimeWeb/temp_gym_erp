# AI_REPAIR_SCOPE — `admin-finance/finance-staff-ledger-management`

- **Role:** `admin`
- **Domain:** `admin-finance`
- **Submodule:** `finance-staff-ledger-management`
- **Database Ownership:** `TENANT_DB.ledger_accounts` + immutable double-entry `TENANT_DB.ledger_entries` (base migration `1766478900000`, additive forward migration `1766481360000-AdminFinanceLedger-AddIntegrityConstraintsAndTriggers.ts`)
- **Read-Only Same-DB Joins:** `staff`, `branches`, `payrolls`, `staff_dues`, `tenant_settings`
- **External Dependency Budget:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`)
- **Zero Route Collision:** `GET /api/v1/admin/hr/staff` remains owned by `admin-hr/hr-staff-management` (Unit 4).
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 12 `admin-finance` submodules (pending)
