# Billing Subscriptions Overview — Forbidden Patterns & Non-Negotiable Guards

- Do NOT fabricate subscription/KPI values when no active subscription exists (return `404 SUB_OVERVIEW.NOT_FOUND`).
- Do NOT return monetary floats; keep exact `BIGINT` minor units and ISO-4217 `currency` (Rule 109).
- Do NOT duplicate sibling subscription routes (`fetchPlans`, `fetchInvoices`, `fetchPaymentMethods`, `upgradePlan`, `setDefaultPaymentMethod`, `removePaymentMethod`).
- Do NOT mix `MASTER_DB` and `TENANT_DB` connections inside a single query or create cross-DB FKs.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
