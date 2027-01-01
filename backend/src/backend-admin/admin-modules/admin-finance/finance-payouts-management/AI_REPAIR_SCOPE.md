# AI_REPAIR_SCOPE — `admin-finance/finance-payouts-management`

- **Role:** `admin`
- **Domain:** `admin-finance`
- **Submodule:** `finance-payouts-management`
- **Database Ownership:** `TENANT_DB.payouts` (base migration `1766479080000`, additive forward migration `1766481540000-AdminFinancePayouts-AddPayoutSettlementMetadata.ts`)
- **Read-Only Same-DB Joins:** `branches`, `payments`, `payrolls`, `expenses`, `tenant_settings` (strictly inside caller `gym_id`)
- **External Dependency Budget:** `3 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `RedisCacheService`)
- **Zero Route Collision:** Strictly owns `/api/v1/admin/payouts`, `/pnl`, `/kpis`, and `/:id`.
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 9 `admin-finance` submodules (pending)
