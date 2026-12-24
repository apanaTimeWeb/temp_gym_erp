# Billing Coupons Management — Backend Contract

## Endpoints
1. `GET /api/v1/admin/coupons/kpis?format={json|rag}` -> `ApiResponse<CouponsKpiWire>`
2. `GET /api/v1/admin/coupons/branch-references?format={json|rag}` -> `ApiResponse<CouponBranchRefWire[]>`
3. `GET /api/v1/admin/coupons?search=&status=&dateRange=&startDate=&endDate=&sortKey=&sortDir=&page=&limit=&format={json|rag}` -> `ApiResponse<CouponWire[]>` + `PaginationMeta`
4. `POST /api/v1/admin/coupons` (`Idempotency-Key` UUIDv4) -> `201 ApiResponse<CouponWire>`
5. `PATCH /api/v1/admin/coupons/:id/toggle` (`Idempotency-Key` UUIDv4) -> `200 ApiResponse<CouponWire>` (`409` if expired)
6. `PATCH /api/v1/admin/coupons/:id` (`Idempotency-Key` UUIDv4) -> `200 ApiResponse<CouponWire>` (`409` if expired; never alters `status`)
7. `DELETE /api/v1/admin/coupons/:id` (`Idempotency-Key` UUIDv4) -> `200 ApiResponse<null>` (soft-delete preserves `coupon_redemptions`)

## Canonical Enums & Money (Rules 95, 109, 118)
- `type`: `FLAT | PERCENT`
- `status`: `ACTIVE | EXPIRED | DISABLED` (filter accepts `ALL`)
- `dateRange`: `ALL_TIME | TODAY | THIS_WEEK | THIS_MONTH | CUSTOM`
- Monetary fields: integer minor units + ISO-4217 `currency`; `revenueLostMinor` reflects real unreversed `coupon_redemptions` rows with `hasMixedCurrencies`.
