# Billing Subscription Payment Methods — Backend Forbidden Patterns

1. **No Raw PAN / CVV / Bank Secrets / Gateway Token Exposure (Rule 35):** Never return or log `gateway_token_id` or unmasked UPI VPAs.
2. **No Deleting the Active Default Payment Method:** Reject with `409 PAYMENT_METHODS.METHOD.IS_DEFAULT`.
3. **No Hard-Delete:** Always soft-delete via `deleted_at`.
4. **No Unsynchronized Default Switching:** Lock active gym rows `ORDER BY id ASC FOR UPDATE` and clear existing default before promoting target.
5. **No Mutation Without UUIDv4 `Idempotency-Key` or Pre-Commit Cache Invalidation.**
6. **No Claiming Sibling Subscription Endpoints (`/fetchSubscription`, `/fetchPlans`, `/fetchInvoices`, `/fetchKPIs`, `/upgradePlan`, `/toggleAutoRenew`).**
7. **No `forRoot()` / Barrels / Relative Imports / Sibling Business Imports / `any`.**
