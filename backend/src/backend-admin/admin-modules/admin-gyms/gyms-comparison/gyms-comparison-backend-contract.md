# Backend Contract — `admin-gyms/gyms-comparison`

## Endpoint
- **`GET /api/v1/admin/gyms/comparison`**
  - Auth: Bearer JWT (`@Roles(UserRole.ADMIN)`)
  - SLA: `TIER_3_COMPLEX_SYNC` (`500ms`), `idempotencyRequired: false`
  - Query params (all optional; bare GET works cleanly):
    - `range?`: `'this_month' | 'last_month' | 'last_3_months' | 'this_year' | 'custom'` (default `'this_month'`)
    - `startDate?`: `YYYY-MM-DD` (required when `range=custom`)
    - `endDate?`: `YYYY-MM-DD` (required when `range=custom`, `startDate <= endDate`, span `<=366d`)
    - `search?`: max 100 chars (branch name, code, city)
    - `format?`: `'json' | 'rag'` (default `'json'`)
  - Responses:
    - `200 OK`: `ApiSuccess<ComparisonBranchView[]>` (or `text/markdown; charset=utf-8` when `format=rag`)
    - `400 Bad Request`: `GYMS_COMPARISON.RANGE.INVALID`
    - `401 Unauthorized`: `GYMS_COMPARISON.AUTH.UNAUTHENTICATED`
    - `500 Internal Server Error`: `GYMS_COMPARISON.QUERY.FAILED`

## Exact Monetary & Operational Semantics
- `status`: canonical `ACTIVE | INACTIVE` (Rule 95)
- `revenueMinor` = settled `payments` − finalized `payment_refunds` (branch currency & branch TZ)
- `expensesMinor` = `approvedExpensesMinor` (`expenses.status = 'APPROVED'` only) + `paidPayrollMinor` (`payrolls.paid_minor`)
- `netProfitMinor` = `revenueMinor - expensesMinor`
- `studentsCount` = `ACTIVE` members (excludes `BLACKLISTED`, `EXPIRED`, `FROZEN`, `INACTIVE`)
- `staffCount` = distinct non-`TERMINATED` staff linked via `branch_staff`
- `currentOccupancy` = open member check-ins today in branch TZ (`check_out_at IS NULL`)
- `equipmentCount` = `0`, `equipmentCountAvailable: false` (no equipment inventory table exists in `TENANT_DB`)
