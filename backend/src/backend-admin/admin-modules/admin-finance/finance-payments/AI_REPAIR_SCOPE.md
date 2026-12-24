# AI_REPAIR_SCOPE — `admin-finance/finance-payments`

- **Role:** `admin`
- **Domain:** `admin-finance`
- **Submodule:** `finance-payments`
- **Database Ownership:** `TENANT_DB.payments` + `TENANT_DB.payment_refunds` (base migration `1766478960000`, additive forward migration `1766481420000-AdminFinancePayments-AddInvoiceAndMetadataColumns.ts`)
- **Read-Only Same-DB Joins:** `members`, `member_subscriptions`, `membership_plans`, `branches` (strictly inside caller `gym_id`)
- **External Dependency Budget:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`)
- **Zero Route Collision:** `GET /api/v1/admin/finance/summary` belongs strictly to sibling `admin-finance/finance-summary` (not duplicated here).
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 11 `admin-finance` submodules (pending)
