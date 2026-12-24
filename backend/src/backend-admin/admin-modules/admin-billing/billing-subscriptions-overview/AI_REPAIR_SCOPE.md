# AI Repair Scope — `admin-billing/billing-subscriptions-overview`

- **Owned Path:** `backend/src/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview`
- **Read-Only Contract:** `frontend/src/app/frontend_admin/admin_billing/billing_subscriptions_overview`
- **Owned Routes (3):** `GET /api/v1/admin/subscriptions/fetchSubscription`, `GET /api/v1/admin/subscriptions/fetchKPIs`, `POST /api/v1/admin/subscriptions/toggleAutoRenew` (`Idempotency-Key` required)
- **Database Targets:** `MASTER_DB` (`platform_saas_subscriptions`, `platform_saas_plans`, `platform_saas_invoices`, `events_outbox`, `audit_logs`) + read-only `TENANT_DB.branches` count
- **Host Wiring Updated:** `admin-billing.module.ts`, `event-registry.constants.ts`, `endpoint-sla.registry.ts`
- **Pre-Split Sibling Routes Excluded:** `fetchPlans`, `fetchInvoices`, `fetchPaymentMethods`, `upgradePlan`, `setDefaultPaymentMethod`, `removePaymentMethod`.
- **Exclusions:** Zero frontend edits, zero sibling module imports, zero duplicate DDL, zero Selenium/E2E/API testing.
