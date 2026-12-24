# Sales Overview — Backend API Contract

## Base Path
`/api/v1/admin/sales` (Bearer JWT, `UserRole.ADMIN`, tenant `gymId` from JWT context)

## Owned Endpoints (Strict 1:1 Ownership)
- `GET /api/v1/admin/sales/overview?branchId&range&startDate&endDate&currency` — returns `{ monthlyRevenue, currency, hasMixedCurrencies, currencyTotals, range, startDate, endDate, timezone, granularity }`. Supports `?format=rag`.
- `GET /api/v1/admin/sales/referral-sources?branchId&range&startDate&endDate&currency` — returns `ReferralDataPoint[]` grouped strictly by `(sourceCode, currency)`. Supports `?format=rag`.

## Query Enums (Rule 95)
`range`: `THIS_MONTH | LAST_MONTH | LAST_3_MONTHS | LAST_6_MONTHS | THIS_YEAR | MONTHLY | YEARLY | CUSTOM`.

## Errors
- `401 SALES_OVERVIEW.AUTH.UNAUTHENTICATED`
- `400 SALES_OVERVIEW.ID.INVALID | SALES_OVERVIEW.RANGE.INVALID | SALES_OVERVIEW.CURRENCY.INVALID`
- `404 SALES_OVERVIEW.BRANCH.NOT_FOUND`
- `500 SALES_OVERVIEW.QUERY.FAILED`
