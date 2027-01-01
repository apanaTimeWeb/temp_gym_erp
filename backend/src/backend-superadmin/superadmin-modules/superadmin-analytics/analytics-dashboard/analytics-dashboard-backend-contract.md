# analytics-dashboard — Backend API Contract

## Owned HTTP Endpoint (`@Controller('superadmin/analytics')`, `@Roles(UserRole.SUPERADMIN)`)

| Method | Path                           | Idempotency    | Status                        | Response                                                    |
| ------ | ------------------------------ | -------------- | ----------------------------- | ----------------------------------------------------------- |
| `GET`  | `/api/v1/superadmin/analytics` | No (read-only) | `200` / `400` / `401` / `403` | `ApiSuccess<AnalyticsApiDataWire>` (supports `?format=rag`) |

## Query Parameters

- `timeRange`: `'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'monthly' | 'yearly' | 'custom'` (default `'this_month'`)
- `customStart` / `customEnd`: required `YYYY-MM-DD` real UTC dates when `timeRange = 'custom'` (`customStart <= customEnd`)

## Metric Formulae (Honest DB-Derived, Minor Units)

- Currency: dominant active `platform_saas_subscriptions.currency` (`'INR'` fallback when empty) — avoids mixing currencies without FX rates.
- `mrr`: sum of active non-deleted subscriptions overlapping `[rangeStart, rangeEnd)`, normalizing `ANNUAL` via `ROUND(amount_minor / 12)`.
- `arr`: `mrr * 12`.
- `activeTenants`: `COUNT(DISTINCT gym_id)` across active non-deleted subscriptions in window.
- `arpu`: `activeTenants > 0 ? Math.round(mrr / activeTenants) : 0`.
- `cancellationRate`: `round1(cancelled / (activeTenants + cancelled) * 100)` (`0` if denom is `0`).
- `ltv`: `cancellationRate > 0 ? Math.round(arpu / (cancellationRate / 100)) : 0`.
- `cac`: `0` (honest — no platform marketing-spend table exists in `MASTER_DB`).
- `mrrDeltaPercent` / `arrDeltaPercent`: percent change vs preceding equal-duration UTC window. _(Note: FE `arrDeltaPercent` UI label currently says `from_last_year` — documented for future label/YoY alignment.)_
- `cancellationDeltaPercent`: `round1(currCancelRate - prevCancelRate)`.
- `monthly[]`: contiguous UTC months (`generate_series`, capped at `60` months for `yearly`) via fan-out-free `LATERAL` aggregates.
- `planRevenue[]`: monthly-normalized revenue grouped by `platform_saas_plans` (includes retired plans for historical fidelity).
