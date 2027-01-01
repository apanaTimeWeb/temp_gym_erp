# `sales-memberships` — Backend API Contract

## Endpoint: `GET /api/v1/admin/sales/all-memberships`
- **Auth:** `Bearer <jwt>` (`UserRole.ADMIN`)
- **SLA Tier:** `TIER_2_STANDARD_CRUD` (`200ms`), `idempotencyRequired: false`
- **Rate Limit:** `AUTHENTICATED_READ`
- **Headers:** `Cache-Control: no-store`
- **Query Params:**
  - `page` (`1..100000`, default `1`)
  - `limit` (`1..100`, default `10`)
  - `branchId` (optional): RFC UUIDv4 or `'all'`
  - `range` (optional): `'this_month' | 'last_month' | 'last_3_months' | 'last_6_months' | 'this_year' | 'monthly' | 'yearly' | 'custom'`
  - `startDate` / `endDate` (required for `custom`): `YYYY-MM-DD`, `startDate <= endDate`, max `366` days
  - `membershipFilter` (optional): `'all' | 'active' | 'expiring_soon' | 'expired'`
  - `search` (optional): escaped `ILIKE` on member name/email/phone or plan name (`maxLength(120)`)
  - `format` (optional): `'json'` (default) | `'rag'`
- **200 JSON Response:**
  - `data.members[]`: `{ id, memberId, name, email (masked), phone (masked), gender, branch, planId, plan: { id, name, tier }, billingCycle, currencyCode, status, joinDate, expiryDate, paidAmount, paidAmountMinor, pendingAmount, pendingAmountMinor, photo?, createdAt }`
  - `data.total`: integer
  - `data.meta`: `{ page, limit, total, totalPages }`
- **200 Markdown (`?format=rag`):** `Content-Type: text/markdown; charset=utf-8` (PII-masked)
- **Error Codes:**
  - `401` `SALES_MEMBERSHIPS.AUTH.UNAUTHENTICATED`
  - `400` `SALES_MEMBERSHIPS.RANGE.INVALID`
  - `404` `SALES_MEMBERSHIPS.BRANCH.NOT_FOUND`
  - `500` `SALES_MEMBERSHIPS.QUERY.FAILED`
