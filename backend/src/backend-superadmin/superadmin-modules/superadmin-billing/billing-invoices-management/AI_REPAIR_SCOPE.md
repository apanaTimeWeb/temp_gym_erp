# AI_REPAIR_SCOPE — `billing-invoices-management`

- **Role:** `superadmin`
- **Domain:** `superadmin-billing`
- **Submodule Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management`
- **FE Counterpart:** `frontend/src/app/frontend_superadmin/superadmin_billing/billing_invoices_management`
- **Owned Tables (`MASTER_DB`):** `platform_saas_subscriptions`, `platform_saas_invoices`
- **Authorized Same-DB Reads:** `platform_gyms`, `platform_saas_plans`, `platform_settings` (`invoice_recovery_policy`)
- **Core Dependency Slots (`7/7`):** `ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`, `IdempotencyService`, `UnitOfWorkService`, `S3StorageService`
- **Forbidden Edits:** Sibling submodules (`billing-coupons-management`, `billing-plans-management`, `billing-usage-meters-dashboard`), applied migration `1766477320000`, `exports:` arrays, cross-module TS imports, fake S3/PDF URLs, raw float currency math.
