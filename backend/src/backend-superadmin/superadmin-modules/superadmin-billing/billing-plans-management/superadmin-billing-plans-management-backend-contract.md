# API Contract — `billing-plans-management`

Base path: `/api/v1/superadmin/saas-billing/plans` (`SUPERADMIN` Bearer JWT required).

- `GET /`: query `page>=1`, `limit<=100`, `search?`, `status?: ALL|ACTIVE|ARCHIVED`, `sortBy?: name|priceMonthly|maxMembers`, `order?: asc|desc`, `format?: json|rag`. Returns `ApiSuccess<SubscriptionPlan[]>` + `meta` (or Markdown).
- `GET /business-controls`: returns `ApiSuccess<SuperadminBillingPlansV1Data>` (`addons: []`, real catalog versions, currency-safe pending migration summary).
- `GET /:id`: returns `ApiSuccess<SubscriptionPlan>` or `404 PLAN.RECORD.NOT_FOUND`.
- `POST /`: UUIDv4 `Idempotency-Key` required; integer minor units; returns `201` `ApiSuccess<SubscriptionPlan>` or `409 PLAN.NAME.DUPLICATE`.
- `PATCH /:id`: UUIDv4 `Idempotency-Key` required; bumps `version_number`; returns `200` `ApiSuccess<SubscriptionPlan>`.
- `PATCH /:id/archive`: UUIDv4 `Idempotency-Key` required; sets `is_active = false` preserving subscriptions; returns `200` `ApiSuccess<SubscriptionPlan>`.
- `DELETE /:id`: UUIDv4 `Idempotency-Key` required; returns `409 PLAN.DELETE.HAS_ACTIVE_TENANTS` if subscribed, else `200` `ApiSuccess<null>`.
