# Domain: `admin-billing` — Master Feature Index

- **Aggregator Module:** `admin-billing.module.ts`
- **Active Submodules:**
  - `billing-plans-catalog/` (Unit 7 — membership plans CRUD, minor-unit pricing tiers, ISO-4217 currency, tax BPS)
  - `billing-coupons-management/` (Unit 8 — promo coupons CRUD, lifecycle toggle, real `coupon_redemptions` KPIs, tenant-timezone expiry, branch scope validation)
  - `billing-subscription-payment-methods/` (Unit 9 — PCI-safe tokenized payment methods list, atomic single-default switch, soft-delete with default `409` guard)
  - `billing-subscription-invoices/` (Unit 25 — read-only `MASTER_DB` paginated SaaS invoice history, BIGINT minor units, private PDF withholding, `?format=rag`)
  - `billing-subscription-plans/` (Unit 26 — `MASTER_DB` public SaaS plans catalog + idempotent `PENDING` upgrade request workflow)
  - `billing-subscriptions-overview/` (Unit 27 — `MASTER_DB` active subscription & KPIs + `TENANT_DB` branch count + idempotent `auto_renew` toggle)
  - `billing-usage-analytics/` (Unit 28 — `MASTER_DB` metered usage analytics + live `TENANT_DB` counts + idempotent `PENDING` upgrade request + `?format=rag`)
- **Domain Status:** **`7 / 7` submodules COMPLETE** (`billing-plans-catalog`, `billing-coupons-management`, `billing-subscription-payment-methods`, `billing-subscription-invoices`, `billing-subscription-plans`, `billing-subscriptions-overview`, `billing-usage-analytics`).
