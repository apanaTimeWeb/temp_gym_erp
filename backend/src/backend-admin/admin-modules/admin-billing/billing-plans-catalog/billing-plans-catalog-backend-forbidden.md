# Billing Plans Catalog — Backend Forbidden Patterns

1. **No Floating-Point Money or Tax Rates:** Store integer minor units + ISO-4217 `currency` and integer `tax_rate_bps` (`0..10000`).
2. **No Invented Default Prices:** `createPlan` requires explicit non-negative integers for all 4 duration prices.
3. **No Deleting In-Use Plans:** Block soft-delete with `409 PLANS.PLAN.IN_USE` when active/pending/frozen subscriptions reference the plan.
4. **No Mutation Without UUIDv4 `Idempotency-Key`.**
5. **No Pre-Commit Cache Invalidation:** Use `session.onAfterCommit(...)` strictly.
6. **No `forRoot()` / Barrels / Relative Imports / Sibling Business Imports / `any`.**
