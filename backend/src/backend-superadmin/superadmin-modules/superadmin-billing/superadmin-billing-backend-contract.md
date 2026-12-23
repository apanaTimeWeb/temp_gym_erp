# `superadmin-billing` — Domain Contracts

| Submodule | Base Prefix | Routes | Status |
|---|---|---|---|
| `billing-coupons-management` | `/api/v1/superadmin/saas-billing/coupons` | `7` | Active (`GET /`, `GET /:id/redemptions`, `POST /`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id`, `POST /:id/restore`) |
| `billing-invoices-management` | `/api/v1/superadmin/saas-billing/invoices` | `7` | Active (`GET /`, `GET /tenants`, `GET /export`, `GET /recovery-center`, `GET /:invoiceId/download`, `POST /manual-payment`, `POST /:invoiceId/resend`) |
| `billing-plans-management` | `/api/v1/superadmin/saas-billing/plans` | `7` | Active (`GET /`, `GET /business-controls`, `GET /:id`, `POST /`, `PATCH /:id`, `PATCH /:id/archive`, `DELETE /:id`) |
| `billing-usage-meters-dashboard` | `/api/v1/superadmin/usage-meters` | `1` | Active (`GET /`) |
