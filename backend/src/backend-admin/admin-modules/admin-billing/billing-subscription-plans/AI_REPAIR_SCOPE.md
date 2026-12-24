# AI Repair Scope — `admin-billing/billing-subscription-plans`

- **Owned Path:** `backend/src/backend-admin/admin-modules/admin-billing/billing-subscription-plans`
- **Read-Only Contract:** `frontend/src/app/frontend_admin/admin_billing/billing_subscription_plans`
- **Owned Routes (2):** `GET /api/v1/admin/subscriptions/fetchPlans`, `POST /api/v1/admin/subscriptions/upgradePlan` (`Idempotency-Key` required)
- **Database Target:** `MASTER_DB` (read-only catalog from `platform_saas_plans`/`platform_saas_subscriptions`; durable `PENDING` upgrade requests written to `platform_saas_plan_upgrade_requests` + `events_outbox` + `audit_logs`)
- **Host Wiring Updated:** `admin-billing.module.ts`, `event-registry.constants.ts`, `endpoint-sla.registry.ts`
- **Pre-Split Sibling Routes Excluded:** `fetchSubscription`, `fetchInvoices`, `fetchPaymentMethods`, `fetchKPIs`, `toggleAutoRenew`, `setDefaultPaymentMethod`, `removePaymentMethod`.
- **Exclusions:** Zero frontend edits, zero sibling module imports, zero duplicate DDL, zero auto-activation of unpaid subscriptions, zero Selenium/E2E/API testing.
