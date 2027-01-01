# `admin-billing/billing-usage-analytics` — Forbidden Actions

1. Do **NOT** import sibling modules, services, repositories, DTOs, or helpers under `backend-admin/admin-modules/*`.
2. Do **NOT** create duplicate DDL or migrations for `platform_usage_meters`, `platform_saas_plans`, `platform_saas_subscriptions`, `platform_saas_plan_upgrade_requests`, `members`, `staff`, or `branches`.
3. Do **NOT** perform direct writes to `TENANT_DB` tables or sibling `MASTER_DB` tables.
4. Do **NOT** synthesize fake `usageHistory` rows when `platform_usage_meters` is empty.
5. Do **NOT** use raw integer HTTP status codes in TypeScript; always use `HttpStatus` enum.
6. Do **NOT** perform float math on `price_minor` money values; emit `monthlyPriceMinor` + ISO-4217 `currency`.
7. Do **NOT** accept `tenantId` or `gymId` from client body/query; always read from `TenantContextService`.
8. Do **NOT** edit `frontend/` files or run Selenium / backend E2E / HTTP API tests.
