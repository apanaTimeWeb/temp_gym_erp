# AI Repair Scope — `admin-billing/billing-subscription-invoices`

- **Owned Path:** `backend/src/backend-admin/admin-modules/admin-billing/billing-subscription-invoices`
- **Read-Only Contract:** `frontend/src/app/frontend_admin/admin_billing/billing_subscription_invoices`
- **Owned Route (1):** `GET /api/v1/admin/subscriptions/fetchInvoices`
- **Database Target:** `MASTER_DB` (read-only consumer of `platform_saas_invoices`, `platform_saas_subscriptions`, `platform_saas_plans` via `MasterDataSourceProvider`)
- **Host Wiring Updated:** `admin-billing.module.ts`, `endpoint-sla.registry.ts`
- **Pre-Split Sibling Routes Excluded:** `fetchSubscription`, `fetchPlans`, `fetchPaymentMethods`, `fetchKPIs`, `upgradePlan`, `toggleAutoRenew`, `setDefaultPaymentMethod`, `removePaymentMethod` (owned by sibling `admin-billing/*` submodules; zero duplicate routes).
- **Exclusions:** Zero frontend edits, zero sibling module imports/writes, zero duplicate DDL, zero fake base64 PDF URLs, zero Selenium/E2E/API testing.
