# AI_REPAIR_SCOPE — `billing-plans-management`

- **Role:** `superadmin`
- **Domain:** `superadmin-billing`
- **Submodule Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management`
- **FE Counterpart:** `frontend/src/app/frontend_superadmin/superadmin_billing/billing_plans_management`
- **Owned Tables (`MASTER_DB`):** `platform_saas_plans`, `platform_saas_plan_upgrade_requests`
- **Authorized Same-DB Reads:** `platform_saas_subscriptions` (activeTenants count & delete guard)
- **Core Dependency Slots (`6/7`):** `ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`, `IdempotencyService`, `UnitOfWorkService`
- **Forbidden Edits:** Sibling submodules, applied migration `1766477260000`, `platform_saas_subscriptions` DDL, `exports:` arrays, cross-module TS imports, fake add-ons.
