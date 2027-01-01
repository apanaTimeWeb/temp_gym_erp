# `sales-membership-report` — Backend API Contract

## Endpoint: `GET /api/v1/admin/sales/membership-report`
- **Auth:** `Bearer <jwt>` (`UserRole.ADMIN`)
- **SLA Tier:** `TIER_3_COMPLEX_SYNC` (`500ms`), `idempotencyRequired: false`
- **Rate Limit:** `AUTHENTICATED_READ`
- **Headers:** `Cache-Control: no-store`
- **Query Params:**
  - `branchId` (optional): RFC UUIDv4 or `'all'`
  - `range` (optional): `'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'monthly' | 'yearly' | 'custom'` (default `'this_month'`)
  - `startDate` / `endDate` (optional, required for `custom`): `YYYY-MM-DD`, `startDate <= endDate`, max `366` days
  - `search` (optional): plan name search (`maxLength(120)`)
  - `format` (optional): `'json'` (default) | `'rag'`
- **200 JSON Response:**
  - `data.report[]`: `{ id, planId, name, plan, currencyCode, totalMembers, activeMembers, revenue, revenueMinor, receivable, receivableMinor, received, receivedMinor, remaining, remainingMinor, refund, refundMinor, refundAttributed, renewalCount, referralSource?, couponCode? }`
  - `data.totals`: `{ currencyCode, activeCount, revenue, revenueMinor, totalReceivable, totalReceivableMinor, totalReceived, totalReceivedMinor, remaining, remainingMinor, refunds, refundsMinor, refundAttributedByPlan }`
- **200 Markdown (`?format=rag`):** `Content-Type: text/markdown; charset=utf-8`
- **Error Codes:**
  - `401` `SALES_MEM_REPORT.AUTH.UNAUTHENTICATED`
  - `400` `SALES_MEM_REPORT.RANGE.INVALID`
  - `404` `SALES_MEM_REPORT.BRANCH.NOT_FOUND`
  - `500` `SALES_MEM_REPORT.QUERY.FAILED`
