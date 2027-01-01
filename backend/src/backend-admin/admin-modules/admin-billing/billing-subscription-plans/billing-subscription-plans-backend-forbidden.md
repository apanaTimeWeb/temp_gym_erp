# Billing Subscription Plans — Forbidden Patterns & Non-Negotiable Guards

- Do NOT auto-activate an unpaid plan directly in `platform_saas_subscriptions` (submit a durable `PENDING` upgrade request in `platform_saas_plan_upgrade_requests` instead).
- Do NOT return monetary floats; keep exact `BIGINT` minor units and ISO-4217 `currency` (Rule 109).
- Do NOT duplicate sibling subscription routes (`fetchSubscription`, `fetchInvoices`, `fetchPaymentMethods`, `fetchKPIs`, `toggleAutoRenew`, `setDefaultPaymentMethod`, `removePaymentMethod`).
- Do NOT create duplicate entities or migrations for `MASTER_DB.platform_saas_*` tables.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
