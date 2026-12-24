# Backend Contract — `admin-finance/finance-summary`

## Endpoint
- **`GET /api/v1/admin/finance/summary`**
  - Auth: Bearer JWT (`@Roles(UserRole.ADMIN)`)
  - SLA: `TIER_3_COMPLEX_SYNC` (`500ms`), `idempotencyRequired: false`
  - Query params:
    - `branchId?`: UUIDv4 or `'all'`
    - `range?`: `'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'monthly' | 'yearly' | 'custom'` (default `'this_month'`)
    - `startDate?`: `YYYY-MM-DD` (required when `range=custom`)
    - `endDate?`: `YYYY-MM-DD` (required when `range=custom`, `startDate <= endDate`, span `<=366d`)
    - `format?`: `'json' | 'rag'` (default `'json'`)
  - Responses:
    - `200 OK`: `ApiSuccess<FinanceSummaryDataView>` (or `text/markdown; charset=utf-8` when `format=rag`)
    - `400 Bad Request`: `FIN_SUMMARY.RANGE.INVALID`
    - `401 Unauthorized`: `FIN_SUMMARY.AUTH.UNAUTHENTICATED`
    - `404 Not Found`: `FIN_SUMMARY.BRANCH.NOT_FOUND`
    - `500 Internal Server Error`: `FIN_SUMMARY.QUERY.FAILED`

## Exact Monetary & Method Semantics (Rule 109 & Rule 118)
- `totalRevenueMinor` = all-time settled `payments` (`PAID`, `COMPLETED`, `SETTLED`) − finalized `payment_refunds` (`PROCESSED`, `DISBURSED`)
- `totalExpensesMinor` = `approvedExpensesMinor` (`expenses.status = 'APPROVED'` only) + `totalPayrollMinor` (`payrolls.paid_minor`)
- `netProfitMinor` = `totalRevenueMinor - totalExpensesMinor`
- `periodNetProfitMinor` = `monthlyRevenueMinor - periodExpensesMinor`
- `revenueByMethod` keeps exact 4-key compat (`UPI`, `Cash`, `Card`, `NetBanking` = `BANK_TRANSFER` only)
- `revenueByMethodBreakdown` exposes all 6 DB enum values (`CASH`, `UPI`, `CARD`, `BANK_TRANSFER`, `CHEQUE`, `ONLINE_GATEWAY`) separately
- `otherMethodsMinor` = `CHEQUE + ONLINE_GATEWAY` (never lumped into `NetBanking`)
