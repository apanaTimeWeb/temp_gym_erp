# Forbidden Patterns — `billing-plans-management`

1. Never edit applied migration `1766477260000-SuperadminBillingPlans-CreatePlansAndUpgrades.ts`.
2. Never add DDL/indexes on sibling-owned `platform_saas_subscriptions` from this module.
3. Never delete a plan that still has active/trial/past-due subscriptions (always return `409 PLAN.DELETE.HAS_ACTIVE_TENANTS`).
4. Never fabricate add-ons, mock versions, or cross-currency price differences in `business-controls`.
5. Never concatenate unvalidated `sortBy`/`order` strings into SQL `ORDER BY`.
6. Never emit providers in `exports:` or import sibling submodule TypeScript code.
7. Never require `Idempotency-Key` on GET routes.
8. Never use floating-point pricing values on the wire (integer minor units only).
