# analytics-dashboard — Backend Forbidden Rules

1. NEVER fabricate fake MRR, ARR, churn, LTV, CAC, or chart points when `platform_saas_subscriptions` is empty.
2. NEVER import sibling `superadmin-billing` or `superadmin-analytics` services, entities, repositories, or DTOs.
3. NEVER mix different ISO-4217 currencies into a single `SUM(amount_minor)` without verified FX conversion rates.
4. NEVER join active and cancelled subscriptions inside the same `LEFT JOIN` (causes Cartesian fan-out); use `LATERAL` subqueries.
5. NEVER generate unbounded `generate_series` month lists (enforce `ANALYTICS_MAX_SERIES_MONTHS = 60`).
6. NEVER require `Idempotency-Key` on read-only `GET /superadmin/analytics` (`Rule 103`).
7. NEVER add `exports:` to `AnalyticsDashboardModule` or `SuperadminAnalyticsModule`.
8. NEVER emit `statusCode` inside `2xx` `ApiSuccess<T>` envelopes.
