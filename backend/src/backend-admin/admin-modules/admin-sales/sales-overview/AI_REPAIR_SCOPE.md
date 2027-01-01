# AI_REPAIR_SCOPE — `admin-sales/sales-overview`

- **Role:** `admin`
- **Domain:** `admin-sales`
- **Submodule:** `sales-overview`
- **Database Ownership:** `TENANT_DB.referral_sources` (base migration `1766479320000`, additive forward migration `1766481780000-AdminSalesOverview-AddReferralSourceConstraintsAndIndexes.ts`)
- **Read-Only Same-DB Joins:** `payments`, `members`, `branches`, `tenant_settings` (zero mutations)
- **External Dependency Budget:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`)
- **Zero Sibling Coupling:** `AdminSalesModule` mounts `SalesOverviewModule`; zero sibling imports or writes.
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 5 `admin-sales` submodules (pending)
