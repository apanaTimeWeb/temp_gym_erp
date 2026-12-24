# Billing Coupons Management — Backend Forbidden Patterns

1. **No Fabricated KPI Estimates:** Never calculate `revenueLost` as `usedCount * averageDiscount`; aggregate real unreversed `coupon_redemptions.discount_minor`.
2. **No Soft-Delete on Immutable Ledger:** `coupon_redemptions` never carries `deleted_at`; soft-delete on `coupons` preserves FK history.
3. **No Editing or Toggling Expired Coupons:** Reject with `409 COUPONS.COUPON.EXPIRED` evaluated in tenant `business_timezone`.
4. **No Silent Status Reactivation on Edit:** `PATCH /:id` omits `status`.
5. **No Mixed `["all", uuid]` Branch Scopes or Foreign-Gym Branch IDs.**
6. **No Mutation Without UUIDv4 `Idempotency-Key` or Pre-Commit Cache Invalidation.**
7. **No `forRoot()` / Barrels / Relative Imports / Sibling Business Imports / `any`.**
