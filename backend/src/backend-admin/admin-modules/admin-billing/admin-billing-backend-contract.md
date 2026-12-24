# Domain: `admin-billing` — Backend Contract Index

## Mounted Routes (`billing-plans-catalog`)
- `GET /api/v1/admin/plans/fetchAllPlans`
- `GET /api/v1/admin/plans/:id`
- `POST /api/v1/admin/plans/createPlan` (`Idempotency-Key` UUIDv4)
- `POST /api/v1/admin/plans/updatePlan` (`Idempotency-Key` UUIDv4)
- `DELETE /api/v1/admin/plans/deletePlan` (`Idempotency-Key` UUIDv4)

## Mounted Routes (`billing-coupons-management`)
- `GET /api/v1/admin/coupons/kpis`
- `GET /api/v1/admin/coupons/branch-references`
- `GET /api/v1/admin/coupons`
- `POST /api/v1/admin/coupons` (`Idempotency-Key` UUIDv4)
- `PATCH /api/v1/admin/coupons/:id/toggle` (`Idempotency-Key` UUIDv4)
- `PATCH /api/v1/admin/coupons/:id` (`Idempotency-Key` UUIDv4)
- `DELETE /api/v1/admin/coupons/:id` (`Idempotency-Key` UUIDv4)

## Mounted Routes (`billing-subscription-payment-methods`)
- `GET /api/v1/admin/subscriptions/fetchPaymentMethods`
- `POST /api/v1/admin/subscriptions/setDefaultPaymentMethod` (`Idempotency-Key` UUIDv4)
- `DELETE /api/v1/admin/subscriptions/removePaymentMethod` (`Idempotency-Key` UUIDv4)

## Mounted Routes (`billing-subscription-invoices`)
- `GET /api/v1/admin/subscriptions/fetchInvoices`

## Mounted Routes (`billing-subscription-plans`)
- `GET /api/v1/admin/subscriptions/fetchPlans`
- `POST /api/v1/admin/subscriptions/upgradePlan` (`Idempotency-Key` UUIDv4)

## Mounted Routes (`billing-subscriptions-overview`)
- `GET /api/v1/admin/subscriptions/fetchSubscription`
- `GET /api/v1/admin/subscriptions/fetchKPIs`
- `POST /api/v1/admin/subscriptions/toggleAutoRenew` (`Idempotency-Key` UUIDv4)

## Mounted Routes (`billing-usage-analytics`)
- `GET /api/v1/admin/usage`
- `POST /api/v1/admin/usage/upgrade-request` (`Idempotency-Key` UUIDv4)

**Domain Status:** All **`7 / 7`** `admin-billing` submodules mounted and contracted.
