# Forbidden Patterns — `billing-usage-meters-dashboard`

1. Never edit applied migration `1766477440000-SuperadminBillingUsage-CreateUsageMetersTable.ts`.
2. Never `SUM()` gauge metrics (`db_mb`, `media_mb`, `active_members`, `total_members`, `staff_count`, `*_limit`) across multiple days — always pick the latest snapshot (`period_date DESC`).
3. Never fabricate meter rows or fake limits on empty DBs or missing plan subscriptions.
4. Never emit `null` for `apiCallsLimit` (omit when absent).
5. Never require `Idempotency-Key` on this read-only `GET` endpoint.
6. Never export providers from `BillingUsageMetersDashboardModule` or import sibling submodule TS code.
