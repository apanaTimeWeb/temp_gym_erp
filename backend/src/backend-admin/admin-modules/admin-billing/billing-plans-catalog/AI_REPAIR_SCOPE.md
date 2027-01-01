# AI_REPAIR_SCOPE — `admin-billing/billing-plans-catalog`

- **Role:** `admin`
- **Domain:** `admin-billing`
- **Submodule:** `billing-plans-catalog`
- **Database Ownership:** `TENANT_DB.membership_plans` (forward migration `1766481120000-AdminBillingPlans-AddTierPricingColumns.ts`)
- **Read-Only Same-DB Guard:** `member_subscriptions` (counts active/pending/frozen subscriptions before delete -> `409`)
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`BILLING.PLAN.{CREATED,UPDATED,DELETED}`)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 6 `admin-billing` submodules (pending)
