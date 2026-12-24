# AI_REPAIR_SCOPE — `admin-billing/billing-coupons-management`

- **Role:** `admin`
- **Domain:** `admin-billing`
- **Submodule:** `billing-coupons-management`
- **Database Ownership:** `TENANT_DB.coupons` + immutable `TENANT_DB.coupon_redemptions` (base migration `1766478720000`, additive forward migration `1766481180000-AdminBillingCoupons-AddMetadataAndScopeColumns.ts`)
- **Read-Only Same-DB Lookups:** `branches` (names & active ownership checks), `tenant_settings` (`business_timezone`), `coupon_redemptions` (real unreversed discount sum)
- **Audit & Outbox Writes:** `audit_logs` + `events_outbox` (`BILLING.COUPON.{CREATED,UPDATED,TOGGLED,DELETED}`)
- **External Dependency Budget:** `5 / 7` (`TenantContextService`, `TenantDataSourceManagerService`, `UnitOfWorkService`, `IdempotencyService`, `RedisCacheService`)
- **Excluded Out-of-Scope Folders:** `frontend/` (read-only), remaining 5 `admin-billing` submodules (pending)
