# Billing Subscription Invoices — Forbidden Patterns & Non-Negotiable Guards

- Do NOT emit fake `data:application/pdf;base64,...` invoice PDF URLs or leak private `pdf_object_key` values (Rule 32).
- Do NOT return monetary floats; keep exact integer minor units and ISO-4217 `currency` (Rule 109).
- Do NOT duplicate sibling subscription routes (`fetchSubscription`, `fetchPlans`, `fetchPaymentMethods`, `fetchKPIs`, `upgradePlan`, `toggleAutoRenew`, `setDefaultPaymentMethod`, `removePaymentMethod`).
- Do NOT create duplicate entities or migrations for `MASTER_DB.platform_saas_*` tables.
- Do NOT import sibling business modules, services, repositories, or DTOs; keep zero root bootstrap calls.
