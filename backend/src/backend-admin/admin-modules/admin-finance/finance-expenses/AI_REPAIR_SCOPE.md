# AI_REPAIR_SCOPE — `admin-finance/finance-expenses`

- **Role:** `admin`
- **Domain:** `admin-finance`
- **Submodule:** `finance-expenses`
- **Database Ownership:** `TENANT_DB.expenses` (base migration `1766479020000`, additive forward migration `1766481480000-AdminFinanceExpenses-AddExpenseMetadataAndConstraints.ts`)
- **Read-Only Same-DB Joins:** `branches` (strictly inside caller `gym_id`)
- **External Dependency Budget:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`)
- **Zero Route Collision:** Strictly owns `/api/v1/admin/finance/expenses*`. Legacy FE literal `/admin/finance/payments/fetchExpenses` is NOT mounted under `finance-payments` (`FCR-049`), and `/admin/finance/summary` belongs strictly to `admin-finance/finance-summary`.
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 10 `admin-finance` submodules (pending)
