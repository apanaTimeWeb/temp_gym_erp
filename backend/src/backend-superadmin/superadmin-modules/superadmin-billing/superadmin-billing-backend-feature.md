# superadmin-billing — Domain Feature Overview

Pure aggregator domain (`SuperadminBillingModule`):

- `billing-coupons-management/` (`Unit 11`): Active — SaaS promo coupons CRUD, status toggle, soft-delete/restore, and immutable redemptions (`/api/v1/superadmin/saas-billing/coupons`).
- `billing-invoices-management/` (`Unit 12`): Active — SaaS invoices listing, tenant picker, manual payment creation (`BIGINT` minor units), S3 CSV export, S3 PDF download lookup, transactional outbox resend, and recovery-center (`/api/v1/superadmin/saas-billing/invoices`).
- `billing-plans-management/` (`Unit 13`): Active — SaaS subscription plans catalog CRUD, archive, active-tenant-guarded delete, and business-controls snapshot (`/api/v1/superadmin/saas-billing/plans`).
- `billing-usage-meters-dashboard/` (`Unit 14`): Active — Read-only tenant usage meter aggregation (`GET /api/v1/superadmin/usage-meters`, counter `SUM` + latest gauge snapshot + plan quotas).
