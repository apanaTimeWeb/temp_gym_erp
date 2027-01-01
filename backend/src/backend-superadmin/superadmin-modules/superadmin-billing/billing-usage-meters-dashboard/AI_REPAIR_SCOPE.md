# AI_REPAIR_SCOPE — `billing-usage-meters-dashboard`

- **Role:** `superadmin`
- **Domain:** `superadmin-billing`
- **Submodule Path:** `backend/src/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard`
- **FE Counterpart:** `frontend/src/app/frontend_superadmin/superadmin_billing/billing_usage_meters_dashboard`
- **Owned Tables (`MASTER_DB`):** `platform_usage_meters`
- **Authorized Same-DB Reads:** `platform_gyms`, `platform_saas_subscriptions`, `platform_saas_plans`
- **Core Dependency Slots (`4/7`):** `ApiResponse`, `TenantContext`, `RolesGuard`, `RateLimitGuard`
- **Forbidden Edits:** Sibling submodules, applied migration `1766477440000`, `exports:` arrays, cross-module TS imports, `SUM()` on gauge metrics.
